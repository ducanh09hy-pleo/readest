import { create } from 'zustand';
import type { Book } from '@/types/book';
import { getProgressPercentage } from '@/app/library/utils/libraryUtils';

/** `all`, `reading`, `done`, or `group:<name>` for one of the reader's own groups. */
export type LeoFilter = string;

export const LEO_SEARCH_ID = 'leo-search';

interface LeoLibraryState {
  screen: 'shelf' | 'notes';
  filter: LeoFilter;
  searching: boolean;
  setScreen: (screen: 'shelf' | 'notes') => void;
  setFilter: (filter: LeoFilter) => void;
  setSearching: (searching: boolean) => void;
}

/** Kept outside the page, so closing a book returns to the same place. */
export const useLeoLibrary = create<LeoLibraryState>((set) => ({
  screen: 'shelf',
  filter: 'all',
  searching: false,
  setScreen: (screen) => set({ screen }),
  setFilter: (filter) => set({ filter }),
  setSearching: (searching) => set({ searching }),
}));

export const isDone = (book: Book) =>
  book.readingStatus === 'finished' || getProgressPercentage(book) === 100;

export const isReading = (book: Book) =>
  !isDone(book) && book.readingStatus !== 'abandoned' && (getProgressPercentage(book) ?? 0) > 0;

/** Nested groups ("A/B") file under their first level: the chips are one row. */
export const topGroup = (book: Book) => book.groupName?.split('/')[0]?.trim() || '';

const matches = (book: Book, filter: LeoFilter) =>
  filter === 'reading'
    ? isReading(book)
    : filter === 'done'
      ? isDone(book)
      : filter.startsWith('group:')
        ? topGroup(book) === filter.slice(6)
        : true;

export const filterBooks = (books: Book[], filter: LeoFilter) => {
  if (filter === 'all') return books;
  const found = books.filter((book) => !book.deletedAt && matches(book, filter));
  // The last book of a filter can leave it while it is picked.
  return found.length ? found : books;
};

export interface LeoChip {
  id: LeoFilter;
  group?: string;
  count: number;
}

/** Only filters that hold a book get a chip. */
export const getChips = (books: Book[]): LeoChip[] => {
  const live = books.filter((book) => !book.deletedAt);
  const groups = new Map<string, number>();
  for (const book of live) {
    const group = topGroup(book);
    if (group) groups.set(group, (groups.get(group) ?? 0) + 1);
  }
  return [
    { id: 'all', count: live.length },
    { id: 'reading', count: live.filter(isReading).length },
    { id: 'done', count: live.filter(isDone).length },
    ...[...groups]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([group, count]) => ({ id: `group:${group}`, group, count })),
  ].filter(({ id, count }) => id === 'all' || count > 0);
};

/** The book to go on with: the one read last that is not finished. */
export const getResumeBook = (books: Book[]) =>
  books
    .filter((book) => !book.deletedAt && isReading(book))
    .reduce<Book | null>(
      (last, book) => (!last || book.updatedAt > last.updatedAt ? book : last),
      null,
    );

export const leoColumns = (width: number) => (width < 640 ? 2 : width < 900 ? 4 : 5);
