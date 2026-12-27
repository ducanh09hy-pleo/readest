import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import type { Book } from '@/types/book';
import { formatAuthors } from '@/utils/book';
import { getProgressPercentage } from '@/app/library/utils/libraryUtils';
import ProgressLine from './ProgressLine';
import { isDone } from './library';

/** The lines under a cover: how far along, the title, the author. */
const LeoBookLabel: React.FC<{ book: Book }> = ({ book }) => {
  const _ = useTranslation();
  const done = isDone(book);
  const percent = done ? 100 : (getProgressPercentage(book) ?? 0);
  return (
    <div className='flex w-full flex-col pt-4'>
      <div className='text-base-content/75 flex items-center gap-2 text-[13px]'>
        <ProgressLine percent={percent} className='flex-1' />
        <span className='tabular-nums'>
          {done ? _('Finished') : percent > 0 ? `${percent}%` : _('Not started')}
        </span>
      </div>
      <h4 dir='auto' className='mt-1 line-clamp-2 text-[15px] font-semibold leading-snug'>
        {book.title}
      </h4>
      <p className='text-base-content/75 line-clamp-1 text-[13px]'>
        {formatAuthors(book.author, book.primaryLanguage)}
      </p>
    </div>
  );
};

export default LeoBookLabel;
