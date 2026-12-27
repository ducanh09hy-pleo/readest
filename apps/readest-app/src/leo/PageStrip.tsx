import React, { useEffect, useRef } from 'react';
import { Virtuoso, type VirtuosoHandle } from 'react-virtuoso';
import { PageThumbnail } from '@/app/reader/components/sidebar/PageThumbnails';
import { useTranslation } from '@/hooks/useTranslation';
import { useBookDataStore } from '@/store/bookDataStore';
import { useBookProgress } from '@/store/readerProgressStore';
import { useReaderStore } from '@/store/readerStore';
import { eventDispatcher } from '@/utils/event';
import { LEO_MINIMAL } from './minimal';

export const PAGE_STRIP_HEIGHT = 100;

/** The speech player takes this place while it reads aloud. */
export const usesPageStrip = (bookKey: string) => {
  if (!LEO_MINIMAL || useReaderStore.getState().viewStates[bookKey]?.ttsEnabled) return false;
  const data = useBookDataStore.getState().getBookData(bookKey);
  return data?.book?.format === 'PDF' && !!data.bookDoc?.getPageThumbnail;
};

/** A PDF's pages in a row: it follows the slider, and a tap opens a page. */
const PageStrip: React.FC<{ bookKey: string; previewFraction: number | null }> = (props) => {
  // Thumbnails are drawn on demand: none while the bars are hidden.
  const visible = useReaderStore((s) => s.hoveredBookKey === props.bookKey);
  if (!usesPageStrip(props.bookKey)) return null;
  return visible ? <Pages {...props} /> : <div style={{ height: PAGE_STRIP_HEIGHT }} />;
};

const Pages: typeof PageStrip = ({ bookKey, previewFraction }) => {
  const _ = useTranslation();
  const list = useRef<VirtuosoHandle>(null);
  const bookDoc = useBookDataStore((s) => s.getBookData(bookKey)?.bookDoc);
  const getView = useReaderStore((s) => s.getView);
  const current = useBookProgress(bookKey)?.section?.current ?? 0;
  const count = bookDoc?.sections.length ?? 0;
  const shown =
    previewFraction === null
      ? current
      : Math.min(count - 1, Math.max(0, Math.round(previewFraction * count) - 1));

  useEffect(() => {
    list.current?.scrollToIndex({ index: shown, align: 'center' });
  }, [shown]);

  if (!bookDoc || !count) return null;
  return (
    <div role='group' aria-label={_('Pages')} style={{ height: PAGE_STRIP_HEIGHT }}>
      <Virtuoso
        ref={list}
        horizontalDirection
        className='no-scrollbar'
        style={{ height: PAGE_STRIP_HEIGHT }}
        totalCount={count}
        fixedItemHeight={62}
        initialTopMostItemIndex={{ index: shown, align: 'center' }}
        itemContent={(page) => (
          <div className='w-[62px]'>
            <PageThumbnail
              bookHash={bookKey.split('-')[0]!}
              bookDoc={bookDoc}
              page={page}
              visible
              isCurrent={page === shown}
              onClick={() => {
                eventDispatcher.dispatch('navigate', { bookKey, index: page });
                getView(bookKey)?.goTo(page);
              }}
            />
          </div>
        )}
      />
    </div>
  );
};

export default PageStrip;
