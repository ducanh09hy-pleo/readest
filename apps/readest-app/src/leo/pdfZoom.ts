import { useEffect } from 'react';
import { MIN_ZOOM_LEVEL } from '@/services/constants';
import { useBookDataStore } from '@/store/bookDataStore';
import { useReaderStore } from '@/store/readerStore';
import type { FoliateView } from '@/types/view';
import { eventDispatcher } from '@/utils/event';
import { LEO_MINIMAL } from './minimal';

const DOUBLE_TAP_ZOOM = 200;
const GLIDE_MS = 160;

export const isLeoPDF = (bookKey: string) =>
  LEO_MINIMAL && useBookDataStore.getState().getBookData(bookKey)?.book?.format === 'PDF';

type Turn = (...args: unknown[]) => unknown;

/**
 * A turned page opens where the last one was panned to, not in the middle. The
 * renderer does that under its horizontal pan lock, so the lock is on just while
 * a page turns: it must never be left on, or a finger could not pan sideways.
 */
export const keepPanAcrossTurns = (renderer: FoliateView['renderer']) => {
  const target = renderer as unknown as HTMLElement & Record<'next' | 'prev', Turn>;
  let turns = 0;
  for (const name of ['next', 'prev'] as const) {
    const turn = target[name];
    target[name] = async (...args) => {
      turns += 1;
      target.toggleAttribute('lock-pan-x', true);
      try {
        return await turn.apply(target, args);
      } finally {
        turns -= 1;
        if (!turns) target.removeAttribute('lock-pan-x');
      }
    };
  }
};

/** A double tap zooms in on the spot, and the next one shows the whole page. */
export const usePDFDoubleTap = (bookKey: string, view: FoliateView | null) => {
  useEffect(() => {
    if (!LEO_MINIMAL || !view) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const handleMessage = ({ data }: MessageEvent) => {
      if (data?.bookKey !== bookKey || data.type !== 'iframe-double-click') return;
      if (!isLeoPDF(bookKey) || timer) return;
      const settings = useReaderStore.getState().getViewSettings(bookKey);
      const { renderer } = view;
      if (!settings || !renderer.pinchZoom || renderer.hasAttribute('pinching')) return;
      const from = Math.max(MIN_ZOOM_LEVEL, settings.zoomLevel);
      const to = from > 100 ? 100 : DOUBLE_TAP_ZOOM;
      const glide = !settings.isEink;
      renderer.pinchZoom(to / from, { x: data.windowX, y: data.windowY }, glide);
      timer = setTimeout(
        () => {
          timer = undefined;
          renderer.pinchEnd?.(true);
          eventDispatcher.dispatch('pinch-zoom', { bookKey, zoomLevel: to });
        },
        glide ? GLIDE_MS : 0,
      );
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      clearTimeout(timer);
    };
  }, [bookKey, view]);
};
