import clsx from 'clsx';
import React from 'react';

const Chip: React.FC<{
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ selected, onClick, children }) => (
  <button
    type='button'
    aria-pressed={selected}
    onClick={onClick}
    className={clsx(
      'flex min-h-11 flex-none items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium',
      selected
        ? 'not-eink:bg-primary not-eink:text-primary-content eink:bg-base-content eink:text-base-100!'
        : 'bg-base-300/60 eink-bordered',
    )}
  >
    {children}
  </button>
);

export default Chip;
