import clsx from 'clsx';
import React from 'react';
import { flushSync } from 'react-dom';
import { MdSearch } from 'react-icons/md';
import { PiBooks, PiNotePencil } from 'react-icons/pi';
import { useTranslation } from '@/hooks/useTranslation';
import { useThemeStore } from '@/store/themeStore';
import { LEO_SEARCH_ID, useLeoLibrary } from './library';

/** How much of the shelf's end the floating bar covers. */
export const LEO_NAV_SPACE = 112;

const raised =
  'bg-base-100 eink-bordered shadow-[0_6px_22px_rgba(0,0,0,0.24)] eink:shadow-none pointer-events-auto';

const LeoNav: React.FC = () => {
  const _ = useTranslation();
  const bottom = useThemeStore((s) => s.safeAreaInsets?.bottom ?? 0);
  const { screen, setScreen, setSearching } = useLeoLibrary();
  const tabs = [
    { id: 'shelf', label: _('Library'), Icon: PiBooks },
    { id: 'notes', label: _('Notes'), Icon: PiNotePencil },
  ] as const;

  return (
    <nav
      aria-label={_('Navigation')}
      className='pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center gap-2.5'
      style={{ paddingBottom: `${bottom + 16}px` }}
    >
      <div className={clsx(raised, 'flex rounded-full p-1.5')}>
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type='button'
            aria-pressed={screen === id}
            onClick={() => setScreen(id)}
            className={clsx(
              'flex h-13 w-24 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-medium',
              screen === id && 'bg-base-300 eink:bg-base-content eink:text-base-100!',
            )}
          >
            <Icon size={22} aria-hidden='true' />
            {label}
          </button>
        ))}
      </div>
      <button
        type='button'
        aria-label={_('Search Books')}
        className={clsx(raised, 'grid h-16 w-16 place-items-center rounded-full')}
        onClick={() => {
          // Within the tap, or Android keeps its keyboard down; and after the
          // shelf has mounted, which takes the focus for itself.
          flushSync(() => {
            setScreen('shelf');
            setSearching(true);
          });
          document.getElementById(LEO_SEARCH_ID)?.focus();
        }}
      >
        <MdSearch size={26} />
      </button>
    </nav>
  );
};

export default LeoNav;
