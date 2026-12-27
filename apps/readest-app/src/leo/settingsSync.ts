import type { EnvConfigType } from '@/services/environment';
import type { SyncStrategy } from '@/services/sync/file/engine';
import { ancestorsOf, buildBasePath } from '@/services/sync/file/layout';
import type { FileSyncProvider } from '@/services/sync/file/provider';
import { useReaderStore } from '@/store/readerStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useThemeStore } from '@/store/themeStore';
import { LEO_THEME_TEXTURES, type ThemeMode } from '@/styles/themes';
import type { ViewSettings } from '@/types/book';
import type { SystemSettings } from '@/types/settings';
import { PAGE_HEADER_PX, PAPER_SIZE } from './look';

/**
 * The look of the app follows its reader from the phone to the tablet, in one
 * small file beside the library's. What depends on the screen stays with each
 * device: text size, margins, scrolling, two pages, e-ink and the photo.
 *
 * Settings that belong together change together, and of two devices the later
 * change wins.
 */
const VIEW_GROUPS = {
  font: ['defaultFont', 'serifFont', 'overrideFont'],
  weight: ['fontWeight'],
  spacing: ['lineHeight'],
  layout: ['overrideLayout'],
  justify: ['fullJustification'],
  paper: ['leoPaper'],
  info: ['showHeader', 'showFooter'],
  trim: ['trimPDFMargins'],
  turn: ['pageTurnStyle', 'animated'],
} as const satisfies Record<string, readonly (keyof ViewSettings)[]>;

type Value = Record<string, unknown>;
export interface LeoSyncEntry {
  value: Value;
  /** When this value was picked. 0: it was here before the first sync. */
  at: number;
}
export type LeoSyncEntries = Record<string, LeoSyncEntry>;

const FILE = 'leo-settings.json';
const MODES: unknown[] = ['auto', 'light', 'dark'] satisfies ThemeMode[];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** E-ink has a theme of its own and never animates: neither is the reader's pick. */
const isHeldByEink = (group: string, settings: SystemSettings) =>
  settings.globalViewSettings.isEink && (group === 'theme' || group === 'turn');

const readValues = (settings: SystemSettings): Record<string, Value> => {
  const view = settings.globalViewSettings;
  const { readerThemeColor, readerThemeMode } = useThemeStore.getState();
  const values: Record<string, Value> = {
    theme: { color: readerThemeColor, mode: readerThemeMode },
  };
  for (const [group, keys] of Object.entries(VIEW_GROUPS)) {
    values[group] = Object.fromEntries(
      keys.map((key) => [key, key === 'leoPaper' ? view.leoPaper !== false : view[key]]),
    );
  }
  return Object.fromEntries(
    Object.entries(values).filter(([group]) => !isHeldByEink(group, settings)),
  );
};

/** What this device has, each value dated by when it was last seen to change. */
export const readEntries = (settings: SystemSettings, now = Date.now()): LeoSyncEntries => {
  const known = settings.leoSync ?? {};
  return Object.fromEntries(
    Object.entries(readValues(settings)).map(([group, value]) => {
      const last = known[group];
      if (!last) return [group, { value, at: 0 }];
      return [group, same(last.value, value) ? last : { value, at: Math.max(now, last.at + 1) }];
    }),
  );
};

/** A value this version can use: the same fields, each of the same type. */
const isUsable = (group: string, value: Value | undefined, ours: Value) =>
  !!value &&
  Object.keys(ours).every((key) => typeof value[key] === typeof ours[key]) &&
  (group !== 'theme' ||
    (String(value['color']) in LEO_THEME_TEXTURES && MODES.includes(value['mode'])));

const parse = (raw: string | null): LeoSyncEntries => {
  try {
    const file = JSON.parse(raw || '{}') as { schemaVersion?: number; entries?: LeoSyncEntries };
    return file.schemaVersion === 1 && file.entries ? file.entries : {};
  } catch {
    return {};
  }
};

const applyValues = (settings: SystemSettings, changes: Record<string, Value>) => {
  const { theme, ...groups } = changes;
  const view: ViewSettings = Object.assign(
    {},
    settings.globalViewSettings,
    ...Object.entries(groups).map(([group, value]) =>
      Object.fromEntries(
        VIEW_GROUPS[group as keyof typeof VIEW_GROUPS].map((key) => [key, value[key]]),
      ),
    ),
  );
  if (view.showHeader || view.showFooter) {
    view.marginTopPx = Math.max(view.marginTopPx, PAGE_HEADER_PX);
    view.marginBottomPx = Math.max(view.marginBottomPx, PAGE_HEADER_PX);
  }
  if (theme) {
    const { setScopedThemeColor, setScopedThemeMode } = useThemeStore.getState();
    const color = theme['color'] as string;
    for (const scope of ['library', 'reader'] as const) {
      setScopedThemeColor(scope, color);
      setScopedThemeMode(scope, theme['mode'] as ThemeMode);
    }
    // A photo picked on this device stays over the new color.
    const hasPhoto = settings.customTextures?.some(
      ({ id, deletedAt }) => id === view.backgroundTextureId && !deletedAt,
    );
    if (!hasPhoto) {
      view.backgroundTextureId = LEO_THEME_TEXTURES[color] ?? 'none';
      view.backgroundOpacity = 1;
      view.backgroundSize = PAPER_SIZE;
    }
  }
  return view;
};

export const syncLeoSettings = async (
  envConfig: EnvConfigType,
  provider: FileSyncProvider,
  strategy: SyncStrategy,
): Promise<void> => {
  const path = `${buildBasePath(provider.rootPath)}/${FILE}`;
  const remote = parse(await provider.readText(path));
  const { settings, setSettings, saveSettings } = useSettingsStore.getState();
  const local = readEntries(settings);

  // A page being read does not change under its reader: the next pass, after
  // the book is closed, brings the rest.
  const receives = strategy !== 'send' && !useReaderStore.getState().bookKeys.length;
  const changes: Record<string, Value> = {};
  const merged: LeoSyncEntries = { ...remote };
  const known: LeoSyncEntries = { ...settings.leoSync };
  for (const [group, ours] of Object.entries(local)) {
    const theirs = remote[group];
    const usable = isUsable(group, theirs?.value, ours.value);
    // At a tie the shared value wins, so a device new to the sync adopts it.
    if (theirs && usable && theirs.at >= ours.at) {
      const isNew = !same(theirs.value, ours.value);
      if (isNew && !receives) continue;
      if (isNew) changes[group] = theirs.value;
      known[group] = theirs;
    } else {
      // Another version's value, unless this one was picked later.
      if (theirs && !usable && theirs.at >= ours.at) continue;
      known[group] = ours;
      merged[group] = ours;
    }
  }

  if (!same(known, settings.leoSync ?? {}) || Object.keys(changes).length) {
    const next = {
      ...settings,
      ...(Object.keys(changes).length && { globalViewSettings: applyValues(settings, changes) }),
      leoSync: known,
    };
    setSettings(next);
    await saveSettings(envConfig, next);
  }
  if (strategy === 'receive' || same(merged, remote)) return;
  await provider.ensureDir(ancestorsOf(path));
  await provider.writeText(
    path,
    JSON.stringify({ schemaVersion: 1, entries: merged }),
    'application/json',
  );
};
