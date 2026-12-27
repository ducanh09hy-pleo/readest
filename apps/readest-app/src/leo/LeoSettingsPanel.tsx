import clsx from 'clsx';
import React, { useEffect, useRef, useState } from 'react';
import { MdClose } from 'react-icons/md';
import { useEnv } from '@/context/EnvContext';
import { applyPageTurnAttributes } from '@/app/reader/hooks/useCapturedTurn';
import { saveViewSettings } from '@/helpers/settings';
import { useBackgroundTexture } from '@/hooks/useBackgroundTexture';
import { useEinkMode } from '@/hooks/useEinkMode';
import { useTranslation } from '@/hooks/useTranslation';
import { useBookDataStore } from '@/store/bookDataStore';
import { useDeviceControlStore } from '@/store/deviceStore';
import { useReaderStore } from '@/store/readerStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useThemeStore } from '@/store/themeStore';
import { PREDEFINED_TEXTURES } from '@/styles/textures';
import { getDefaultThemeColor, LEO_THEME_TEXTURES, themes, ThemeMode } from '@/styles/themes';
import type { ViewSettings } from '@/types/book';
import { getMaxInlineSize } from '@/utils/config';
import { eventDispatcher } from '@/utils/event';
import { getStyles } from '@/utils/style';
import { openDriveSettings } from './openDriveSettings';

const BOOK_FONT = '';
const FONTS = [
  'Literata',
  'Newsreader',
  'Source Serif 4',
  'Lora',
  'EB Garamond',
  'Merriweather',
  'Alegreya',
  'Bitter',
  'Crimson Pro',
  'Noto Serif',
  'Vollkorn',
  'Be Vietnam Pro',
  'Signika Negative',
  'IBM Plex Mono',
  'Monaspace Xenon',
];
const SLIDER_SAVE_DELAY_MS = 120;
const PAGE_HEADER_PX = 44;
const THEME_BEFORE_EINK_KEY = 'leoThemeBeforeEink';

type Tab = 'look' | 'page' | 'pdf';

const Segments = <T extends string>({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onPick: (value: T) => void;
}) => (
  <div
    role='group'
    aria-label={label}
    className='bg-base-300/60 eink-bordered grid auto-cols-fr grid-flow-col rounded-xl p-[3px]'
  >
    {options.map(([option, text]) => (
      <button
        key={option}
        type='button'
        aria-pressed={option === value}
        onClick={() => onPick(option)}
        className={clsx(
          'min-h-11 rounded-[10px] px-1 text-sm font-medium',
          option === value
            ? 'bg-base-100 text-base-content eink:bg-base-content eink:text-base-100!'
            : 'text-base-content/75 eink:text-base-content',
        )}
      >
        {text}
      </button>
    ))}
  </div>
);

const SwitchRow: React.FC<{
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
}> = ({ label, hint, checked, disabled, onChange }) => (
  <label
    className={clsx(
      'flex min-h-14 cursor-pointer items-center justify-between gap-4 py-2',
      disabled && 'opacity-50',
    )}
  >
    <span className='text-[15px] font-medium'>
      {label}
      <span className='text-base-content/75 block text-[13px] font-normal'>{hint}</span>
    </span>
    <input
      type='checkbox'
      role='switch'
      aria-checked={checked}
      aria-label={label}
      className='toggle toggle-primary shrink-0'
      checked={checked}
      disabled={disabled}
      onChange={onChange}
    />
  </label>
);

const SliderRow: React.FC<{
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format?: (value: number) => string;
  onSave: (value: number) => void;
}> = ({ label, min, max, step, value, format = String, onSave }) => {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<(() => void) | null>(null);

  useEffect(() => setDraft(value), [value]);
  // Closing the panel right after a drag still saves where it ended.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      pending.current?.();
    },
    [],
  );

  const handleChange = (next: number) => {
    setDraft(next);
    if (timer.current) clearTimeout(timer.current);
    pending.current = () => {
      pending.current = null;
      onSave(next);
    };
    timer.current = setTimeout(() => pending.current?.(), SLIDER_SAVE_DELAY_MS);
  };

  return (
    <label className='grid min-h-11 grid-cols-[84px_minmax(0,1fr)_40px] items-center gap-3 text-[14.5px] font-medium'>
      {label}
      <input
        type='range'
        aria-label={label}
        className='accent-primary h-11 w-full'
        min={min}
        max={max}
        step={step}
        value={draft}
        onChange={(event) => handleChange(Number(event.target.value))}
      />
      <span className='text-base-content/75 text-end font-normal tabular-nums'>
        {format(draft)}
      </span>
    </label>
  );
};

const LeoSettingsPanel: React.FC<{ bookKey: string }> = ({ bookKey }) => {
  const _ = useTranslation();
  const { envConfig, appService } = useEnv();
  const { settings, setSettingsDialogOpen, setRequestedPanel, setActiveSettingsItemId } =
    useSettingsStore();
  const { getView, getViewSettings } = useReaderStore();
  const { isDarkMode, readerThemeColor, readerThemeMode, setScopedThemeColor, setScopedThemeMode } =
    useThemeStore();
  const { acquireBackKeyInterception, releaseBackKeyInterception } = useDeviceControlStore();
  const { applyBackgroundTexture } = useBackgroundTexture();
  const { applyEinkMode } = useEinkMode();
  const [tab, setTab] = useState<Tab>('look');
  const panelRef = useRef<HTMLDivElement>(null);

  const viewSettings = getViewSettings(bookKey) || settings.globalViewSettings;
  const bookData = useBookDataStore.getState().getBookData(bookKey);
  const isPDF = bookData?.book?.format === 'PDF';

  const close = () => setSettingsDialogOpen(false);
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    setRequestedPanel(null);
    setActiveSettingsItemId(null);
    panelRef.current?.focus();
    const handleKey = (event: KeyboardEvent | CustomEvent) => {
      if (event instanceof CustomEvent) {
        if (event.detail.keyName !== 'Back') return false;
        closeRef.current();
        return true;
      }
      if (event.key === 'Escape') closeRef.current();
      return false;
    };
    window.addEventListener('keydown', handleKey);
    if (appService?.isAndroidApp) acquireBackKeyInterception();
    eventDispatcher.onSync('native-key-down', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      if (appService?.isAndroidApp) releaseBackKeyInterception();
      eventDispatcher.offSync('native-key-down', handleKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = <K extends keyof ViewSettings>(key: K, value: ViewSettings[K], applyStyles = true) =>
    saveViewSettings(envConfig, bookKey, key, value, false, applyStyles);

  const applyTurn = () => {
    const view = getView(bookKey);
    const current = getViewSettings(bookKey);
    if (view && current) applyPageTurnAttributes(view, current, !!bookData?.isFixedLayout);
  };

  const applyTexture = async (textureId: string) => {
    const texture = {
      backgroundTextureId: textureId,
      backgroundOpacity: 1,
      backgroundSize: '320px',
    };
    await save('backgroundOpacity', texture.backgroundOpacity, false);
    await save('backgroundSize', texture.backgroundSize, false);
    await save('backgroundTextureId', texture.backgroundTextureId, false);
    applyBackgroundTexture(envConfig, { ...viewSettings, ...texture });
  };

  // The library follows the reader, so one choice covers the whole app.
  const pickTheme = (name: string) => {
    setScopedThemeColor('library', name);
    setScopedThemeColor('reader', name);
    applyTexture(LEO_THEME_TEXTURES[name] ?? 'none');
  };
  const pickMode = (mode: ThemeMode) => {
    setScopedThemeMode('library', mode);
    setScopedThemeMode('reader', mode);
  };

  const isSerifSlot = viewSettings.defaultFont.toLowerCase() === 'serif';
  const font = viewSettings.overrideFont && isSerifSlot ? viewSettings.serifFont : BOOK_FONT;
  const pickFont = async (name: string) => {
    if (name !== BOOK_FONT) {
      await save('defaultFont', 'Serif', false);
      await save('serifFont', name, false);
    }
    await save('overrideFont', name !== BOOK_FONT);
  };

  const saveMargin = async (px: number) => {
    await save('marginLeftPx', px, false);
    await save('marginRightPx', px, false);
    await save('compactMarginLeftPx', px, false);
    await save('compactMarginRightPx', px, false);
  };

  const pickFlow = async (scrolled: boolean) => {
    await save('scrolled', scrolled);
    const view = getView(bookKey);
    const current = getViewSettings(bookKey);
    if (!view || !current) return;
    view.renderer.setAttribute('flow', scrolled ? 'scrolled' : 'paginated');
    view.renderer.setAttribute('max-inline-size', `${getMaxInlineSize(current)}px`);
    view.renderer.setStyles?.(getStyles(current));
    applyTurn();
  };

  const turn = !viewSettings.animated
    ? 'none'
    : viewSettings.pageTurnStyle === 'curl'
      ? 'curl'
      : 'slide';
  const pickTurn = async (style: 'curl' | 'slide' | 'none') => {
    if (style !== 'none') await save('pageTurnStyle', style, false);
    await save('animated', style !== 'none', false);
    getView(bookKey)?.renderer.toggleAttribute(
      'animated',
      style !== 'none' && !viewSettings.isEink,
    );
    applyTurn();
  };

  const twoPages = viewSettings.maxColumnCount > 1;
  const toggleTwoPages = async () => {
    const count = twoPages ? 1 : 2;
    const spread = twoPages ? 'none' : 'auto';
    await save('maxColumnCount', count, false);
    await save('spreadMode', spread, false);
    const view = getView(bookKey);
    const current = getViewSettings(bookKey);
    if (!view || !current) return;
    view.renderer.setAttribute('max-column-count', count);
    view.renderer.setAttribute('max-inline-size', `${getMaxInlineSize(current)}px`);
    if (bookData?.isFixedLayout) view.renderer.setAttribute('spread', spread);
  };

  const showsInfo = viewSettings.showHeader || viewSettings.showFooter;
  const toggleInfo = async () => {
    const shown = !showsInfo;
    if (shown) {
      // The header and footer print inside the margins, which must hold them.
      await save('marginTopPx', Math.max(viewSettings.marginTopPx, PAGE_HEADER_PX), false);
      await save('marginBottomPx', Math.max(viewSettings.marginBottomPx, PAGE_HEADER_PX), false);
    }
    await save('showHeader', shown, false);
    await save('showFooter', shown, false);
  };

  const eink = !viewSettings.isEink ? 'off' : viewSettings.isColorEink ? 'color' : 'mono';
  const pickEink = async (mode: 'off' | 'mono' | 'color') => {
    const isEink = mode !== 'off';
    const switched = isEink !== viewSettings.isEink;
    await save('isColorEink', mode === 'color');
    await save('isEink', isEink);
    getView(bookKey)?.renderer.toggleAttribute('eink', isEink);
    getView(bookKey)?.renderer.toggleAttribute('animated', !isEink && viewSettings.animated);
    applyEinkMode(isEink);
    applyTurn();
    if (!switched) return;
    // E-ink reads best in plain black and white; the theme comes back after.
    if (isEink) localStorage.setItem(THEME_BEFORE_EINK_KEY, readerThemeColor);
    const name = isEink
      ? 'contrast'
      : (localStorage.getItem(THEME_BEFORE_EINK_KEY) ?? getDefaultThemeColor());
    setScopedThemeColor('library', name);
    setScopedThemeColor('reader', name);
    await applyTexture(LEO_THEME_TEXTURES[name] ?? 'none');
  };

  const leoThemes = themes.filter(({ name }) => name in LEO_THEME_TEXTURES);

  return (
    <div className='fixed inset-0 z-[110]'>
      <button
        type='button'
        tabIndex={-1}
        aria-label={_('Close')}
        className='absolute inset-0 h-full w-full cursor-default'
        onClick={close}
      />
      <div
        ref={panelRef}
        role='dialog'
        aria-modal='true'
        aria-label={_('Settings')}
        tabIndex={-1}
        className={clsx(
          'bg-base-200 text-base-content eink:bg-base-100 eink:border-base-content eink:border-t eink:shadow-none',
          'absolute inset-x-0 bottom-0 flex max-h-[75%] flex-col gap-3.5 rounded-t-[20px] px-4 pt-3.5',
          'shadow-[0_-6px_24px_rgba(0,0,0,0.18)] outline-hidden sm:px-8',
        )}
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)' }}
      >
        <div className='flex items-center gap-2'>
          <div className='flex-1'>
            <Segments<Tab>
              label={_('Settings')}
              value={tab}
              options={[
                ['look', _('Text and Theme')],
                ['page', _('Page')],
                ['pdf', _('PDF, E-ink')],
              ]}
              onPick={setTab}
            />
          </div>
          <button
            type='button'
            aria-label={_('Close')}
            className='grid h-11 w-11 place-items-center rounded-xl'
            onClick={close}
          >
            <MdClose size={22} />
          </button>
        </div>

        <div className='min-h-0 overflow-y-auto'>
          {tab === 'look' && (
            <div className='grid gap-3 md:grid-cols-[minmax(0,480px)_minmax(0,1fr)] md:gap-10'>
              <div className='flex min-w-0 flex-col gap-3.5'>
                <Segments<'auto' | 'light' | 'dark'>
                  label={_('Theme Mode')}
                  value={
                    readerThemeMode === 'light' || readerThemeMode === 'dark'
                      ? readerThemeMode
                      : 'auto'
                  }
                  options={[
                    ['auto', _('Auto')],
                    ['light', _('Light Theme')],
                    ['dark', _('Dark Theme')],
                  ]}
                  onPick={pickMode}
                />
                <div
                  className={clsx(
                    'grid grid-cols-5 gap-x-2 gap-y-2.5 p-1',
                    viewSettings.isEink && 'opacity-45',
                  )}
                >
                  {leoThemes.map(({ name, label, colors }) => {
                    const palette = isDarkMode ? colors.dark : colors.light;
                    const texture = PREDEFINED_TEXTURES.find(
                      ({ id }) => id === LEO_THEME_TEXTURES[name],
                    );
                    return (
                      <button
                        key={name}
                        type='button'
                        aria-pressed={name === readerThemeColor}
                        disabled={viewSettings.isEink}
                        onClick={() => pickTheme(name)}
                        className='flex min-w-0 flex-col items-stretch gap-1.5 text-center text-xs font-medium'
                      >
                        <span
                          className={clsx(
                            'grid h-12 place-items-center rounded-[10px] text-xl md:h-16',
                            name === readerThemeColor
                              ? 'outline-primary eink:outline-base-content outline-[2.5px] outline-offset-2'
                              : 'outline-base-content/20 outline-1 -outline-offset-1',
                          )}
                          style={{
                            backgroundColor: palette['base-100'],
                            backgroundImage: texture?.url ? `url(${texture.url})` : undefined,
                            backgroundSize: '320px',
                            color: palette['base-content'],
                            fontFamily: 'Literata, serif',
                          }}
                        >
                          Aa
                        </span>
                        <span className='truncate'>{_(label)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className='flex min-w-0 flex-col gap-2.5'>
                <div
                  role='group'
                  aria-label={_('Font')}
                  className='no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0'
                >
                  {[BOOK_FONT, ...FONTS].map((name) => (
                    <button
                      key={name}
                      type='button'
                      aria-pressed={name === font}
                      onClick={() => pickFont(name)}
                      className={clsx(
                        'min-h-11 flex-none whitespace-nowrap rounded-[10px] px-3 text-base',
                        name === font
                          ? 'bg-primary text-primary-content eink:bg-base-content eink:text-base-100!'
                          : 'bg-base-300/60 eink-bordered',
                      )}
                      style={{ fontFamily: name ? `'${name}', serif` : undefined }}
                    >
                      {name ? name.replace(' 4', '') : _('Book Font')}
                    </button>
                  ))}
                </div>
                <div>
                  <SliderRow
                    label={_('Font Size')}
                    min={12}
                    max={32}
                    step={1}
                    value={viewSettings.defaultFontSize}
                    onSave={(value) => save('defaultFontSize', value)}
                  />
                  <SliderRow
                    label={_('Text Weight')}
                    min={300}
                    max={800}
                    step={100}
                    value={viewSettings.fontWeight}
                    onSave={(value) => save('fontWeight', value)}
                  />
                  <SliderRow
                    label={_('Line Gap')}
                    min={1.2}
                    max={2.2}
                    step={0.05}
                    value={viewSettings.lineHeight}
                    format={(value) => value.toFixed(2)}
                    onSave={(value) => save('lineHeight', value)}
                  />
                  <SliderRow
                    label={_('Margins')}
                    min={8}
                    max={64}
                    step={4}
                    value={viewSettings.marginLeftPx}
                    onSave={saveMargin}
                  />
                </div>
                <SwitchRow
                  label={_('Normalize Book Formatting')}
                  hint={_("Use the app's spacing and alignment instead of the book's")}
                  checked={viewSettings.overrideLayout}
                  onChange={() => save('overrideLayout', !viewSettings.overrideLayout)}
                />
              </div>
            </div>
          )}

          {tab === 'page' && (
            <div className='grid gap-x-12 gap-y-1 md:grid-cols-2'>
              <div className='flex flex-col gap-2 py-2'>
                <span className='text-[15px] font-medium'>{_('How to Read')}</span>
                <Segments<'page' | 'scroll'>
                  label={_('How to Read')}
                  value={viewSettings.scrolled ? 'scroll' : 'page'}
                  options={[
                    ['page', _('Turn Pages')],
                    ['scroll', _('Scroll')],
                  ]}
                  onPick={(mode) => pickFlow(mode === 'scroll')}
                />
              </div>
              <div className='flex flex-col gap-2 py-2'>
                <span className='text-[15px] font-medium'>{_('Page Turn')}</span>
                <Segments<'curl' | 'slide' | 'none'>
                  label={_('Page Turn')}
                  value={viewSettings.isEink ? 'none' : turn}
                  options={[
                    ['curl', _('Curl')],
                    ['slide', _('Slide')],
                    ['none', _('No Animation')],
                  ]}
                  onPick={pickTurn}
                />
              </div>
              <SwitchRow
                label={_('Justify Text')}
                hint={_('Straight edges on both sides')}
                checked={viewSettings.fullJustification}
                onChange={() => save('fullJustification', !viewSettings.fullJustification)}
              />
              <SwitchRow
                label={_('Two Pages on Wide Screens')}
                hint={_('When the tablet is held sideways')}
                checked={twoPages}
                onChange={toggleTwoPages}
              />
              <SwitchRow
                label={_('Chapter Name and Page Number')}
                hint={_('In small print around the page')}
                checked={showsInfo}
                onChange={toggleInfo}
              />
            </div>
          )}

          {tab === 'pdf' && (
            <div className='grid gap-x-12 gap-y-1 md:grid-cols-2'>
              <SwitchRow
                label={_('Trim White Margins')}
                hint={isPDF || !bookKey ? _('Larger text on small screens') : _('PDF books only')}
                checked={viewSettings.trimPDFMargins}
                onChange={() => save('trimPDFMargins', !viewSettings.trimPDFMargins, false)}
              />
              <div className='flex flex-col gap-2 py-2'>
                <span className='text-[15px] font-medium'>{_('E-ink Screen')}</span>
                <Segments<'off' | 'mono' | 'color'>
                  label={_('E-ink Screen')}
                  value={eink}
                  options={[
                    ['off', _('Off')],
                    ['mono', _('Black and White')],
                    ['color', _('Color E-ink')],
                  ]}
                  onPick={pickEink}
                />
                <span className='text-base-content/75 text-[13px]'>
                  {_('Turns off page animations and paper texture.')}
                </span>
              </div>
              {!bookKey && (
                <button
                  type='button'
                  className='bg-base-300/60 eink-bordered min-h-11 rounded-xl px-4 text-start text-[15px] font-medium'
                  onClick={openDriveSettings}
                >
                  {_('Google Drive')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeoSettingsPanel;
