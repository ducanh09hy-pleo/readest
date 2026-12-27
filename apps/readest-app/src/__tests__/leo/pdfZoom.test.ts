import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FoliateView } from '@/types/view';
import { eventDispatcher } from '@/utils/event';

const h = vi.hoisted(() => ({ format: 'PDF', settings: { zoomLevel: 100, isEink: false } }));
vi.mock('@/leo/minimal', () => ({ LEO_MINIMAL: true }));
vi.mock('@/store/bookDataStore', () => ({
  useBookDataStore: { getState: () => ({ getBookData: () => ({ book: { format: h.format } }) }) },
}));
vi.mock('@/store/readerStore', () => ({
  useReaderStore: { getState: () => ({ getViewSettings: () => h.settings }) },
}));

import { keepPanAcrossTurns, usePDFDoubleTap } from '@/leo/pdfZoom';

describe('keepPanAcrossTurns', () => {
  const setup = (next: () => Promise<unknown>) =>
    Object.assign(document.createElement('div'), { next, prev: next });

  it('locks the pan only while pages turn, also when turns overlap', async () => {
    const done: (() => void)[] = [];
    const renderer = setup(() => new Promise<void>((resolve) => done.push(resolve)));
    keepPanAcrossTurns(renderer as unknown as FoliateView['renderer']);
    const first = renderer.next();
    const second = renderer.prev();
    done[0]!();
    await first;
    expect(renderer.hasAttribute('lock-pan-x')).toBe(true);
    done[1]!();
    await second;
    expect(renderer.hasAttribute('lock-pan-x')).toBe(false);
  });

  it('frees the pan when a turn fails', async () => {
    const renderer = setup(() => Promise.reject(new Error('page')));
    keepPanAcrossTurns(renderer as unknown as FoliateView['renderer']);
    await expect(renderer.next()).rejects.toThrow('page');
    expect(renderer.hasAttribute('lock-pan-x')).toBe(false);
  });
});

describe('usePDFDoubleTap', () => {
  const renderer = Object.assign(document.createElement('div'), {
    pinchZoom: vi.fn(),
    pinchEnd: vi.fn(),
  });
  const zoomed = vi.fn();
  const onZoom = (event: CustomEvent) => zoomed(event.detail.zoomLevel);
  const tap = () => {
    const data = { type: 'iframe-double-click', bookKey: 'b', windowX: 30, windowY: 40 };
    window.dispatchEvent(new MessageEvent('message', { data }));
    vi.advanceTimersByTime(500);
  };
  beforeEach(() => {
    vi.useFakeTimers();
    h.format = 'PDF';
    h.settings.zoomLevel = 100;
    eventDispatcher.on('pinch-zoom', onZoom);
  });
  afterEach(() => {
    eventDispatcher.off('pinch-zoom', onZoom);
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it('zooms in on the spot, and back to the whole page', () => {
    const { unmount } = renderHook(() =>
      usePDFDoubleTap('b', { renderer } as unknown as FoliateView),
    );
    tap();
    expect(renderer.pinchZoom).toHaveBeenLastCalledWith(2, { x: 30, y: 40 }, true);
    expect(zoomed).toHaveBeenLastCalledWith(200);
    h.settings.zoomLevel = 250;
    tap();
    expect(renderer.pinchZoom).toHaveBeenLastCalledWith(0.4, { x: 30, y: 40 }, true);
    expect(zoomed).toHaveBeenLastCalledWith(100);
    unmount();
  });

  it('leaves other books alone', () => {
    h.format = 'EPUB';
    const { unmount } = renderHook(() =>
      usePDFDoubleTap('b', { renderer } as unknown as FoliateView),
    );
    tap();
    expect(renderer.pinchZoom).not.toHaveBeenCalled();
    unmount();
  });
});
