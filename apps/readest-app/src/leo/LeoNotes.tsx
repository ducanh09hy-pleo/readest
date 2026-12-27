import React, { useEffect, useState } from 'react';
import { getHighlightColorHex } from '@/app/reader/utils/annotatorUtil';
import { useEnv } from '@/context/EnvContext';
import { useTranslation } from '@/hooks/useTranslation';
import { useLibraryStore } from '@/store/libraryStore';
import { useSettingsStore } from '@/store/settingsStore';
import type { Book } from '@/types/book';
import { formatAuthors } from '@/utils/book';
import Chip from './Chip';
import { LEO_NAV_SPACE } from './LeoNav';
import { useLeoLibrary } from './library';
import { filterNotes, loadNoteGroups, NoteGroup } from './notes';
import { useBackKey } from './useBackKey';

const LeoNotes: React.FC<{ onOpen: (book: Book, cfi: string) => void }> = ({ onOpen }) => {
  const _ = useTranslation();
  const { appService } = useEnv();
  const { settings } = useSettingsStore();
  const library = useLibraryStore((s) => s.library);
  const setScreen = useLeoLibrary((s) => s.setScreen);
  const [groups, setGroups] = useState<NoteGroup[] | null>(null);
  const [filter, setFilter] = useState('all');
  useBackKey(true, () => setScreen('shelf'));

  useEffect(() => {
    if (!appService) return;
    let stale = false;
    loadNoteGroups(appService, useSettingsStore.getState().settings, library).then((found) => {
      if (!stale) setGroups(found);
    });
    return () => {
      stale = true;
    };
  }, [appService, library]);

  const all = (groups ?? []).flatMap(({ notes }) => notes);
  const colors = [...new Set(all.map((note) => note.color).filter((color) => !!color))] as string[];
  const names: Record<string, string> = {
    yellow: _('Yellow'),
    green: _('Green'),
    red: _('Red'),
    blue: _('Blue'),
    violet: _('Violet'),
  };
  const hex = (color?: string) =>
    color ? (getHighlightColorHex(settings, color) ?? color) : 'transparent';
  const shown = filterNotes(groups ?? [], filter);

  return (
    <div
      className='min-h-0 grow overflow-y-auto px-5 sm:px-10'
      style={{ paddingBottom: LEO_NAV_SPACE + 24 }}
    >
      {groups && (
        <p className='text-base-content/75 text-sm'>
          {_('{{count}} notes in all your books', { count: all.length })}
        </p>
      )}
      {groups && all.length === 0 && (
        <p className='mt-8 max-w-md text-[15px]'>
          {_('Highlight a passage while you read and it will be kept here.')}
        </p>
      )}
      {all.length > 0 && (
        <div className='no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 sm:-mx-10 sm:px-10'>
          <Chip selected={filter === 'all'} onClick={() => setFilter('all')}>
            {_('All')}
          </Chip>
          {colors.map((color) => (
            <Chip key={color} selected={filter === color} onClick={() => setFilter(color)}>
              <span
                aria-hidden='true'
                className='border-base-content/30 h-3.5 w-3.5 rounded-full border'
                style={{ backgroundColor: hex(color) }}
              />
              {names[color] ?? _('Other Color')}
            </Chip>
          ))}
          {all.some((note) => note.note?.trim()) && (
            <Chip selected={filter === 'memo'} onClick={() => setFilter('memo')}>
              {_('With a Note')}
            </Chip>
          )}
        </div>
      )}
      <div className='mt-6 flex max-w-3xl flex-col gap-7'>
        {shown.map(({ book, notes }) => (
          <section key={book.hash}>
            <h2 className='text-base font-semibold'>
              {book.title}{' '}
              <span className='text-base-content/75 text-sm font-normal'>
                · {formatAuthors(book.author, book.primaryLanguage)}
              </span>
            </h2>
            {notes.map((note) => (
              <button
                key={note.id}
                type='button'
                onClick={() => onOpen(book, note.cfi)}
                className='border-base-content/20 block w-full border-b py-3.5 text-start'
              >
                {note.text?.trim() && (
                  <span
                    className='line-clamp-6 whitespace-pre-line text-base leading-relaxed'
                    style={{ fontFamily: 'Literata, serif' }}
                  >
                    <span
                      className='eink:underline box-decoration-clone rounded-sm px-0.5 py-0.5'
                      style={{
                        backgroundColor: `color-mix(in srgb, ${hex(note.color)} 38%, transparent)`,
                      }}
                    >
                      {note.text.trim()}
                    </span>
                  </span>
                )}
                {note.note?.trim() && (
                  <span className='mt-2 block whitespace-pre-line text-sm leading-normal'>
                    {note.note.trim()}
                  </span>
                )}
                <span className='text-base-content/75 mt-1.5 block text-[13px]'>
                  {note.page ? `${_('Page {{page}}', { page: note.page })} · ` : ''}
                  {new Date(note.updatedAt).toLocaleDateString()}
                </span>
              </button>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
};

export default LeoNotes;
