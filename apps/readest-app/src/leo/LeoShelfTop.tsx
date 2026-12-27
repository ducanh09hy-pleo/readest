import React from 'react';
import BookCover from '@/components/BookCover';
import { useTranslation } from '@/hooks/useTranslation';
import type { Book } from '@/types/book';
import { getProgressPercentage } from '@/app/library/utils/libraryUtils';
import Chip from './Chip';
import ProgressLine from './ProgressLine';
import { getChips, getResumeBook, useLeoLibrary } from './library';

/** What scrolls away above the books: the one being read, then the filters. */
const LeoShelfTop: React.FC<{ books: Book[]; onOpenBook: (book: Book) => void }> = ({
  books,
  onOpenBook,
}) => {
  const _ = useTranslation();
  const { filter, setFilter } = useLeoLibrary();
  const chips = getChips(books);
  const current = chips.some(({ id }) => id === filter) ? filter : 'all';
  const resume = current === 'all' ? getResumeBook(books) : null;
  const names: Record<string, string> = {
    all: _('All'),
    reading: _('Reading'),
    done: _('Finished'),
  };

  return (
    <div className='flex flex-col gap-4 pb-2 pt-2'>
      {resume && (
        <div className='px-5 sm:px-10'>
          <button
            type='button'
            onClick={() => onOpenBook(resume)}
            className='bg-base-300/60 eink-bordered flex w-full max-w-xl items-center gap-4 rounded-2xl px-4 py-3.5 text-start'
          >
            <span className='leo-cover relative block h-[75px] w-[51px] shrink-0'>
              <BookCover book={resume} coverFit='crop' showSpine isPreview />
            </span>
            <span className='flex min-w-0 flex-1 flex-col gap-1'>
              <span className='text-base-content/75 text-[13px]'>{_('Continue Reading')}</span>
              <span className='truncate text-base font-semibold'>{resume.title}</span>
              <ProgressLine percent={getProgressPercentage(resume) ?? 0} className='mt-1' />
              <span className='text-base-content/75 text-[13px]'>
                {_('Page {{page}} of {{total}}', {
                  page: resume.progress?.[0] ?? 0,
                  total: resume.progress?.[1] ?? 0,
                })}
              </span>
            </span>
          </button>
        </div>
      )}
      {chips.length > 1 && (
        <div className='no-scrollbar flex gap-2 overflow-x-auto px-5 sm:px-10'>
          {chips.map(({ id, group, count }) => (
            <Chip key={id} selected={id === current} onClick={() => setFilter(id)}>
              <span>
                {group ?? names[id]} <span className='font-normal'>{count}</span>
              </span>
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
};

export default LeoShelfTop;
