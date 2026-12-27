import clsx from 'clsx';
import React, { useEffect, useState } from 'react';
import { IoIosList } from 'react-icons/io';
import { MdOutlineHeadphones } from 'react-icons/md';
import { PiNotePencil } from 'react-icons/pi';
import { RiFontSize } from 'react-icons/ri';
import PageJumpInput from '@/app/reader/components/footerbar/PageJumpInput';
import type { FooterBarChildProps } from '@/app/reader/components/footerbar/types';
import { ANDROID_BOTTOM_INSET } from '@/app/reader/components/footerbar/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { useReaderStore } from '@/store/readerStore';
import PageStrip from './PageStrip';
import { openLeoSettings } from './openSettings';

/** The phone's bottom bar: where you are in the book, and four buttons. */
const LeoFooterBar: React.FC<FooterBarChildProps> = ({
  bookKey,
  progressFraction,
  progressValid,
  navigationHandlers,
  forceMobileLayout,
  onSetActionTab,
}) => {
  const _ = useTranslation();
  const ttsEnabled = useReaderStore((s) => !!s.viewStates[bookKey]?.ttsEnabled);
  const [dragged, setDragged] = useState<number | null>(null);
  // The reader has caught up with the drag.
  useEffect(() => setDragged(null), [progressFraction]);
  const value = dragged ?? progressFraction * 100;
  const buttons = [
    { label: _('Contents'), Icon: IoIosList, onClick: () => onSetActionTab('toc') },
    { label: _('Notes'), Icon: PiNotePencil, onClick: () => onSetActionTab('note') },
    {
      label: ttsEnabled ? _('Stop') : _('Listen'),
      Icon: MdOutlineHeadphones,
      onClick: () => onSetActionTab('tts'),
    },
    { label: _('Settings'), Icon: RiFontSize, onClick: () => openLeoSettings(bookKey) },
  ];

  return (
    <div
      className={clsx(
        'not-eink:bg-base-200 eink:bg-base-100 eink:border-base-content eink:border-t z-30 mt-auto w-full px-5 pt-2',
        !forceMobileLayout && 'sm:hidden',
      )}
      style={{ paddingBottom: `calc(${ANDROID_BOTTOM_INSET} + 8px)` }}
    >
      <PageStrip bookKey={bookKey} previewFraction={dragged === null ? null : dragged / 100} />
      {progressValid && (
        <div className='flex h-11 items-center gap-3'>
          <input
            type='range'
            aria-label={_('Reading Progress')}
            className='not-eink:accent-primary eink:[accent-color:var(--color-base-content)] h-11 min-w-0 flex-1'
            min={0}
            max={100}
            step={0.1}
            value={value}
            onChange={(event) => {
              const next = Number(event.target.value);
              setDragged(next);
              navigationHandlers.onProgressChange(next);
            }}
          />
          <PageJumpInput
            bookKey={bookKey}
            showFraction
            previewFraction={dragged === null ? null : dragged / 100}
            className='text-[13px]'
          />
        </div>
      )}
      <div className='flex justify-around'>
        {buttons.map(({ label, Icon, onClick }) => (
          <button
            key={label}
            type='button'
            onClick={onClick}
            className='flex h-13 min-w-18 flex-col items-center justify-center gap-1 text-xs font-medium'
          >
            <Icon size={22} aria-hidden='true' />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default LeoFooterBar;
