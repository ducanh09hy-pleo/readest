import React from 'react';
import { RiFontSize } from 'react-icons/ri';
import { useResponsiveSize } from '@/hooks/useResponsiveSize';
import { useTranslation } from '@/hooks/useTranslation';
import { openLeoSettings } from './openSettings';

/** The tablet's way into the panel; phones have it in the bottom bar. */
const LeoSettingsButton: React.FC<{ bookKey: string }> = ({ bookKey }) => {
  const _ = useTranslation();
  const iconSize = useResponsiveSize(18);
  return (
    <button
      type='button'
      title={_('Text and Theme')}
      aria-label={_('Text and Theme')}
      className='btn btn-ghost touch-target hidden h-8 min-h-8 w-8 p-0 sm:flex'
      onClick={() => openLeoSettings(bookKey)}
    >
      <RiFontSize size={iconSize} />
    </button>
  );
};

export default LeoSettingsButton;
