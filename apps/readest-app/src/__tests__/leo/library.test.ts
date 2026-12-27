import { describe, expect, it, vi } from 'vitest';
import { filterBooks, getChips, getResumeBook, leoColumns } from '@/leo/library';
import { migrateLeoSettings } from '@/leo/minimal';
import { filterNotes, loadNoteGroups } from '@/leo/notes';
import { paperCounts, showsPaper } from '@/leo/PaperPage';
import type { Book, BookNote, ViewSettings } from '@/types/book';
import type { AppService } from '@/types/system';
import type { SystemSettings } from '@/types/settings';

const book = (hash: string, extra: Partial<Book> = {}) =>
  ({ hash, title: hash, author: '', format: 'EPUB', createdAt: 0, updatedAt: 0, ...extra }) as Book;

const shelf = [
  book('new', { groupName: 'Truyện' }),
  book('half', { progress: [50, 100], updatedAt: 5, groupName: 'Truyện/Cũ' }),
  book('later', { progress: [10, 100], updatedAt: 9 }),
  book('done', { progress: [100, 100], updatedAt: 20 }),
  book('marked', { readingStatus: 'finished', updatedAt: 30, progress: [3, 100] }),
  book('gone', { progress: [5, 10], updatedAt: 99, deletedAt: 1 }),
];
const hashes = (books: Book[]) => books.map(({ hash }) => hash);

describe('shelf filters', () => {
  it('sorts books into reading, finished and groups', () => {
    expect(hashes(filterBooks(shelf, 'reading'))).toEqual(['half', 'later']);
    expect(hashes(filterBooks(shelf, 'done'))).toEqual(['done', 'marked']);
    expect(hashes(filterBooks(shelf, 'group:Truyện'))).toEqual(['new', 'half']);
  });

  it('falls back to the whole shelf when a filter has emptied', () => {
    expect(filterBooks([shelf[0]!], 'done')).toHaveLength(1);
  });

  it('offers chips only for filters that hold books', () => {
    expect(getChips(shelf).map(({ id, count }) => [id, count])).toEqual([
      ['all', 5],
      ['reading', 2],
      ['done', 2],
      ['group:Truyện', 2],
    ]);
    expect(getChips([shelf[0]!]).map(({ id }) => id)).toEqual(['all', 'group:Truyện']);
  });

  it('resumes the unfinished book read last', () => {
    expect(getResumeBook(shelf)?.hash).toBe('later');
    expect(getResumeBook([shelf[3]!])).toBeNull();
  });

  it('fits two columns on a phone and five on a tablet held sideways', () => {
    expect([390, 768, 1180].map(leoColumns)).toEqual([2, 4, 5]);
  });
});

describe('notes of every book', () => {
  const note = (id: string, extra: Partial<BookNote>) =>
    ({ id, type: 'annotation', cfi: id, note: '', text: id, updatedAt: 1, ...extra }) as BookNote;
  const configs: Record<string, BookNote[]> = {
    new: [note('a', { color: 'yellow', updatedAt: 3 }), note('b', { type: 'bookmark' })],
    half: [note('c', { note: 'nhớ', updatedAt: 8 }), note('d', { deletedAt: 2 })],
  };
  const appService = {
    loadBookConfig: vi.fn(async ({ hash }: Book) => {
      if (hash === 'later') throw new Error('only on Drive');
      return { booknotes: configs[hash] };
    }),
  } as unknown as AppService;

  it('gathers live highlights, latest book first, past books it cannot read', async () => {
    const groups = await loadNoteGroups(appService, {} as SystemSettings, shelf);
    expect(groups.map((g) => [g.book.hash, g.notes.map((n) => n.id)])).toEqual([
      ['half', ['c']],
      ['new', ['a']],
    ]);
    expect(filterNotes(groups, 'yellow').map((g) => g.book.hash)).toEqual(['new']);
    expect(filterNotes(groups, 'memo').map((g) => g.book.hash)).toEqual(['half']);
  });
});

describe('paper book', () => {
  it('is for paged, reflowable books on ordinary screens', () => {
    const paged = { scrolled: false, isEink: false, vertical: false } as ViewSettings;
    expect(showsPaper(paged, false)).toBe(true);
    expect(showsPaper(paged, true)).toBe(false);
    expect(showsPaper({ ...paged, isEink: true }, false)).toBe(false);
    expect(showsPaper({ ...paged, scrolled: true }, false)).toBe(false);
    expect(showsPaper({ ...paged, leoPaper: false }, false)).toBe(false);
  });

  it('moves the stack from right to left as the book is read', () => {
    expect(paperCounts(0, true)).toEqual({ right: 6, left: 1 });
    expect(paperCounts(1, true)).toEqual({ right: 1, left: 6 });
    expect(paperCounts(0.5, false)).toEqual({ right: 2, left: 0 });
  });
});

describe('migrateLeoSettings', () => {
  it('leaves fonts picked since the first step alone', () => {
    const settings = {
      leoVersion: 1,
      globalViewSettings: { serifFont: 'Lora', defaultFontSize: 16, pageTurnStyle: 'slide' },
    } as unknown as SystemSettings;
    migrateLeoSettings(settings);
    expect(settings.globalViewSettings).toMatchObject({
      serifFont: 'Lora',
      defaultFontSize: 16,
      pageTurnStyle: 'curl',
      leoPaper: true,
    });
    expect(settings.leoVersion).toBe(2);
  });
});
