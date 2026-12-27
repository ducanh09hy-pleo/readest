import clsx from 'clsx';
import React from 'react';
import { MdAdd, MdClose, MdMoreHoriz, MdSearch } from 'react-icons/md';
import type LibraryHeader from '@/app/library/components/LibraryHeader';
import ImportMenu from '@/app/library/components/ImportMenu';
import SettingsMenu from '@/app/library/components/SettingsMenu';
import Dropdown from '@/components/Dropdown';
import { useEnv } from '@/context/EnvContext';
import { useCloudSyncStatus } from '@/hooks/useCloudSyncStatus';
import { useTranslation } from '@/hooks/useTranslation';
import { useLibraryStore } from '@/store/libraryStore';
import { useThemeStore } from '@/store/themeStore';
import { LEO_SEARCH_ID, useLeoLibrary } from './library';
import { useBackKey } from './useBackKey';

type Props = React.ComponentProps<typeof LibraryHeader>;

const roundButton =
  'btn btn-ghost flex h-11 min-h-11 w-11 items-center justify-center rounded-full border-0 p-0';

/** The title, what is on the shelf, and two buttons. Search opens from the bar below. */
const LeoLibraryHeader: React.FC<Props> = (props) => {
  const _ = useTranslation();
  const { appService } = useEnv();
  const { safeAreaInsets, systemUIVisible, statusBarHeight } = useThemeStore();
  const library = useLibraryStore((s) => s.library);
  const { screen, searching, setSearching } = useLeoLibrary();
  const syncStatus = useCloudSyncStatus(0);
  const count = library.filter((book) => !book.deletedAt).length;

  const closeSearch = () => {
    props.onSearchQueryChange('');
    setSearching(false);
  };
  useBackKey(searching && screen === 'shelf', closeSearch);

  return (
    <div
      className='px-5 pb-2 pt-3 sm:px-10 sm:pt-6'
      style={{
        marginTop: appService?.hasSafeAreaInset
          ? `max(${safeAreaInsets?.top ?? 0}px, ${systemUIVisible ? statusBarHeight : 0}px)`
          : undefined,
      }}
    >
      <div className='flex min-h-11 items-center justify-between gap-3'>
        <h1 className='truncate text-[28px] font-bold leading-tight sm:text-[34px]'>
          {screen === 'notes' ? _('Notes') : _('Library')}
        </h1>
        {screen === 'shelf' && (
          <div className='flex items-center gap-1'>
            <Dropdown
              label={_('Import Books')}
              className='dropdown-bottom dropdown-end'
              buttonClassName={clsx(roundButton, 'bg-base-300/60')}
              toggleButton={<MdAdd role='none' size={24} />}
            >
              <ImportMenu
                onImportBooksFromFiles={props.onImportBooksFromFiles}
                onImportBooksFromDirectory={props.onImportBooksFromDirectory}
                onOpenCatalogManager={props.onOpenCatalogManager}
                onOpenFeeds={props.onOpenFeeds}
              />
            </Dropdown>
            <Dropdown
              label={_('More')}
              className='dropdown-bottom dropdown-end'
              buttonClassName={roundButton}
              toggleButton={<MdMoreHoriz role='none' size={24} />}
            >
              <SettingsMenu
                onPullLibrary={props.onPullLibrary}
                onSelectBooks={props.onToggleSelectMode}
              />
            </Dropdown>
          </div>
        )}
      </div>
      {screen === 'shelf' && (
        <p className='text-base-content/75 text-sm'>
          {_('{{count}} books', { count })}
          {!syncStatus.needsSignIn && syncStatus.providers.length > 0 && ` · ${syncStatus.label}`}
        </p>
      )}
      {screen === 'shelf' && searching && (
        <label className='bg-base-300/60 eink-bordered mt-3 flex h-12 max-w-xl items-center gap-2 rounded-full ps-4 pe-1'>
          <MdSearch aria-hidden='true' size={20} className='shrink-0' />
          <input
            id={LEO_SEARCH_ID}
            type='text'
            autoComplete='off'
            spellCheck='false'
            aria-label={_('Search Books')}
            placeholder={_('Title or author')}
            value={props.searchQuery}
            onChange={(event) => props.onSearchQueryChange(event.target.value)}
            className='placeholder:text-base-content/75 min-w-0 flex-1 bg-transparent text-base outline-hidden'
          />
          <button
            type='button'
            aria-label={_('Close')}
            className='grid h-11 w-11 shrink-0 place-items-center'
            onClick={closeSearch}
          >
            <MdClose size={20} />
          </button>
        </label>
      )}
    </div>
  );
};

export default LeoLibraryHeader;
