import type { AnnotationToolType } from '@/types/annotator';
import type { ViewSettings } from '@/types/book';
import type { SystemSettings } from '@/types/settings';

/**
 * Leo Reader is Readest with one settings panel and fewer features. Everything
 * it leaves out is hidden behind this flag, not deleted, so merging upstream
 * stays easy. `.env.tauri` turns it on; the web build and the unit tests run
 * upstream's screens.
 */
export const LEO_MINIMAL = process.env['NEXT_PUBLIC_LEO_MINIMAL'] === '1';

/** What the selection toolbar offers; the color strip shows above it. */
export const LEO_TOOLBAR_ITEMS: AnnotationToolType[] = ['highlight', 'annotate', 'copy'];

export const LEO_SETTINGS_VERSION = 2;

/**
 * Moves settings saved by an earlier build onto Leo's, once. Sizes the reader
 * already changed are kept; only upstream's own defaults give way.
 */
export const toLeoViewSettings = (viewSettings: ViewSettings): ViewSettings => ({
  ...viewSettings,
  defaultFont: 'Serif',
  serifFont: 'Literata',
  overrideFont: true,
  overrideLayout: true,
  fullJustification: true,
  defaultFontSize: viewSettings.defaultFontSize === 16 ? 18 : viewSettings.defaultFontSize,
  lineHeight: viewSettings.lineHeight === 1.4 ? 1.6 : viewSettings.lineHeight,
  marginLeftPx: viewSettings.marginLeftPx === 16 ? 24 : viewSettings.marginLeftPx,
  marginRightPx: viewSettings.marginRightPx === 16 ? 24 : viewSettings.marginRightPx,
  lockHorizontalPan: false,
  annotationQuickAction: null,
  annotationToolbarItems: LEO_TOOLBAR_ITEMS,
});

/** Second step: the paper book turns by curling, and the shelf is one flat list. */
const toPaperBook = (viewSettings: ViewSettings): ViewSettings => ({
  ...viewSettings,
  leoPaper: true,
  pageTurnStyle: 'curl',
  animated: true,
  showHeader: true,
  showFooter: true,
});

export const migrateLeoSettings = (settings: SystemSettings) => {
  const from = settings.leoVersion ?? 0;
  if (from < 1) settings.globalViewSettings = toLeoViewSettings(settings.globalViewSettings);
  if (from < 2) {
    settings.globalViewSettings = toPaperBook(settings.globalViewSettings);
    settings.libraryGroupBy = 'none';
    settings.libraryViewMode = 'grid';
    settings.libraryCoverFit = 'crop';
  }
  settings.leoVersion = LEO_SETTINGS_VERSION;
};
