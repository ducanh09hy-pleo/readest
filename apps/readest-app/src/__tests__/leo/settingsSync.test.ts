import { beforeEach, describe, expect, it, vi } from 'vitest';
import { syncLeoSettings } from '@/leo/settingsSync';
import type { EnvConfigType } from '@/services/environment';
import type { FileSyncProvider } from '@/services/sync/file/provider';
import { useReaderStore } from '@/store/readerStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useThemeStore } from '@/store/themeStore';
import type { ViewSettings } from '@/types/book';
import type { SystemSettings } from '@/types/settings';

const env = {} as EnvConfigType;
let drive: string | null = null;
const writeText = vi.fn(async (_path: string, body: string) => {
  drive = body;
});
const provider = {
  rootPath: '/',
  readText: async () => drive,
  writeText,
  ensureDir: async () => {},
} as unknown as FileSyncProvider;

interface Device {
  settings: SystemSettings;
  color: string;
}
const device = (view: Partial<ViewSettings> = {}, color = 'leo-ivory'): Device => ({
  color,
  settings: {
    globalViewSettings: {
      defaultFont: 'Serif',
      serifFont: 'Literata',
      overrideFont: true,
      fontWeight: 400,
      lineHeight: 1.6,
      overrideLayout: true,
      fullJustification: true,
      showHeader: true,
      showFooter: true,
      marginTopPx: 44,
      marginBottomPx: 44,
      trimPDFMargins: false,
      pageTurnStyle: 'curl',
      animated: true,
      defaultFontSize: 18,
      isEink: false,
      backgroundTextureId: 'none',
      ...view,
    },
  } as SystemSettings,
});

/** Runs one sync as this device would, a minute after the last. */
const sync = async (d: Device) => {
  vi.advanceTimersByTime(60_000);
  useSettingsStore.setState({ settings: d.settings, saveSettings: vi.fn(async () => {}) });
  useThemeStore.setState({ readerThemeColor: d.color, readerThemeMode: 'auto' });
  await syncLeoSettings(env, provider, 'silent');
  d.settings = useSettingsStore.getState().settings;
  d.color = useThemeStore.getState().readerThemeColor;
};
const pick = (d: Device, view: Partial<ViewSettings>) => {
  d.settings = {
    ...d.settings,
    globalViewSettings: { ...d.settings.globalViewSettings, ...view },
  };
};

describe('sharing the look between devices', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    drive = null;
    writeText.mockClear();
    useReaderStore.setState({ bookKeys: [] });
  });

  it('gives a new device the shared look, but not the text size', async () => {
    const phone = device({ serifFont: 'Lora', defaultFontSize: 20 }, 'leo-moss');
    const tablet = device({ defaultFontSize: 26 });
    await sync(phone);
    await sync(tablet);
    expect(tablet.settings.globalViewSettings).toMatchObject({
      serifFont: 'Lora',
      defaultFontSize: 26,
    });
    expect(tablet.color).toBe('leo-moss');
  });

  it('merges changes made on both, the later one winning', async () => {
    const phone = device();
    const tablet = device();
    await sync(phone);
    await sync(tablet);
    pick(phone, { serifFont: 'Lora', lineHeight: 1.8 });
    pick(tablet, { fullJustification: false });
    await sync(phone);
    pick(tablet, { lineHeight: 2 });
    await sync(tablet);
    await sync(phone);
    for (const { settings } of [phone, tablet]) {
      expect(settings.globalViewSettings).toMatchObject({
        serifFont: 'Lora',
        fullJustification: false,
        lineHeight: 2,
      });
    }
  });

  it('writes nothing once the devices agree', async () => {
    const phone = device();
    await sync(phone);
    writeText.mockClear();
    const before = phone.settings;
    await sync(phone);
    expect(writeText).not.toHaveBeenCalled();
    expect(phone.settings).toBe(before);
  });

  it('waits for an open book to be closed', async () => {
    const phone = device();
    const tablet = device();
    await sync(phone);
    await sync(tablet);
    pick(phone, { serifFont: 'Lora' });
    await sync(phone);
    useReaderStore.setState({ bookKeys: ['open'] });
    await sync(tablet);
    expect(tablet.settings.globalViewSettings.serifFont).toBe('Literata');
    useReaderStore.setState({ bookKeys: [] });
    await sync(tablet);
    expect(tablet.settings.globalViewSettings.serifFont).toBe('Lora');
  });

  it('keeps the theme and page turn of an e-ink screen to itself', async () => {
    const phone = device({}, 'leo-moss');
    const eink = device({ isEink: true, animated: false }, 'contrast');
    await sync(phone);
    await sync(eink);
    await sync(phone);
    expect(eink.color).toBe('contrast');
    expect(eink.settings.globalViewSettings.animated).toBe(false);
    expect(phone.color).toBe('leo-moss');
    expect(phone.settings.globalViewSettings.animated).toBe(true);
  });

  it('keeps a photo that is only on this device', async () => {
    const phone = device({}, 'leo-moss');
    const tablet = device({ backgroundTextureId: 'photo' });
    tablet.settings.customTextures = [{ id: 'photo' }] as SystemSettings['customTextures'];
    await sync(phone);
    await sync(tablet);
    expect(tablet.color).toBe('leo-moss');
    expect(tablet.settings.globalViewSettings.backgroundTextureId).toBe('photo');
  });

  it('ignores a damaged file and values it does not know', async () => {
    const phone = device();
    drive = '{broken';
    await sync(phone);
    expect(JSON.parse(drive!).entries.font.value.serifFont).toBe('Literata');
    const file = JSON.parse(drive!);
    file.entries.theme = { value: { color: 'leo-future', mode: 'auto' }, at: Date.now() * 2 };
    file.entries.spacing = { value: { lineHeight: 'wide' }, at: Date.now() * 2 };
    drive = JSON.stringify(file);
    await sync(phone);
    expect(phone.color).toBe('leo-ivory');
    expect(phone.settings.globalViewSettings.lineHeight).toBe(1.6);
  });
});
