import React from 'react';
import { useBookProgress } from '@/store/readerProgressStore';
import { useThemeStore } from '@/store/themeStore';
import type { ViewSettings } from '@/types/book';

export const showsPaper = (viewSettings: ViewSettings, isFixedLayout: boolean) =>
  viewSettings.leoPaper !== false &&
  !viewSettings.isEink &&
  !viewSettings.scrolled &&
  !viewSettings.vertical &&
  !isFixedLayout;

const LAYER_PX = 2;

/** Sheets of paper beyond the page's edge, the nearest first. */
export const paperLayers = (count: number, direction: 1 | -1, sheet: string, line: string) =>
  Array.from({ length: count }, (_, i) => {
    const x = i * LAYER_PX;
    return [
      `${direction * (x + 1)}px ${i + 1}px 0 ${sheet}`,
      `${direction * (x + LAYER_PX)}px ${i + 1}px 0 ${line}`,
    ];
  }).flat();

/** The unread stack thins as you go, and on a spread the read one grows. */
export const paperCounts = (fraction: number, spread: boolean) => {
  const most = spread ? 6 : 4;
  const read = Math.min(1, Math.max(0, fraction));
  return {
    right: Math.max(1, Math.round((1 - read) * most)),
    left: spread ? Math.max(1, Math.round(read * most)) : 0,
  };
};

/**
 * Draws the open book over the page: the desk around it, the stacked edges and
 * the shade of the spine. It sits in the page's margins and takes no part in
 * layout, so text, selection and turning are exactly as without it.
 */
const PaperPage: React.FC<{ bookKey: string; spread: boolean; topInset: number }> = ({
  bookKey,
  spread,
  topInset,
}) => {
  const isDark = useThemeStore((s) => s.isDarkMode);
  const { current = 0, total = 0 } = useBookProgress(bookKey)?.pageinfo ?? {};
  const counts = paperCounts(total > 0 ? (current + 1) / total : 0, spread);
  const sheet = 'color-mix(in srgb, var(--color-base-100) 82%, #ffffff)';
  const line = `color-mix(in srgb, var(--color-base-100) ${isDark ? 62 : 74}%, ${isDark ? '#ffffff' : '#000000'})`;
  const desk = `color-mix(in srgb, var(--color-base-100) ${isDark ? 45 : 82}%, #000000)`;
  const deep = isDark ? 0.45 : 0.17;
  const shade = (side: string, width: number) =>
    `linear-gradient(to ${side}, rgba(0,0,0,${deep}), rgba(0,0,0,${deep / 3.5}) ${width * 0.35}px, transparent ${width}px)`;

  return (
    <div
      aria-hidden='true'
      data-testid='paper-page'
      className='pointer-events-none absolute inset-0 overflow-hidden'
    >
      <div
        className='absolute'
        style={{
          top: Math.max(6, topInset * 0.4),
          bottom: 12,
          left: spread ? 6 + counts.left * LAYER_PX : 0,
          right: 5 + counts.right * LAYER_PX,
          borderRadius: spread ? 4 : '0 5px 5px 0',
          boxShadow: [
            ...paperLayers(counts.right, 1, sheet, line),
            ...paperLayers(counts.left, -1, sheet, line),
            `0 5px 9px 1px rgba(0,0,0,0.3)`,
            `0 0 0 200px ${desk}`,
          ].join(', '),
          backgroundImage: spread
            ? `${shade('right', 80)}, ${shade('left', 80)}`
            : shade('right', 34),
          backgroundPosition: spread ? '100% 0, 0 0' : undefined,
          backgroundSize: spread ? '50% 100%, 50% 100%' : undefined,
          backgroundRepeat: 'no-repeat',
        }}
      />
    </div>
  );
};

export default PaperPage;
