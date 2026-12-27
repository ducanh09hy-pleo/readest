import type { Book, BookNote } from '@/types/book';
import type { AppService } from '@/types/system';
import type { SystemSettings } from '@/types/settings';

export interface NoteGroup {
  book: Book;
  notes: BookNote[];
}

const isShown = (note: BookNote) =>
  !note.deletedAt && note.type === 'annotation' && !!(note.text?.trim() || note.note?.trim());

const BATCH = 8;

/** Every highlight and note on this device, the book annotated last first. */
export const loadNoteGroups = async (
  appService: AppService,
  settings: SystemSettings,
  books: Book[],
): Promise<NoteGroup[]> => {
  const groups: NoteGroup[] = [];
  const live = books.filter((book) => !book.deletedAt);
  for (let i = 0; i < live.length; i += BATCH) {
    const found = await Promise.all(
      live.slice(i, i + BATCH).map(async (book) => {
        // A book known only from Drive has nothing here to read yet.
        const config = await appService.loadBookConfig(book, settings).catch(() => null);
        const notes = (config?.booknotes ?? []).filter(isShown);
        return { book, notes: notes.sort((a, b) => b.updatedAt - a.updatedAt) };
      }),
    );
    groups.push(...found.filter(({ notes }) => notes.length > 0));
  }
  return groups.sort((a, b) => b.notes[0]!.updatedAt - a.notes[0]!.updatedAt);
};

/** `all`, `memo` (has a written note), or a highlight color. */
export const filterNotes = (groups: NoteGroup[], filter: string): NoteGroup[] =>
  filter === 'all'
    ? groups
    : groups
        .map(({ book, notes }) => ({
          book,
          notes: notes.filter((n) => (filter === 'memo' ? !!n.note?.trim() : n.color === filter)),
        }))
        .filter(({ notes }) => notes.length > 0);
