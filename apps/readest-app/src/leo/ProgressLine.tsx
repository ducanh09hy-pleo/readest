import clsx from 'clsx';
import React from 'react';

/** E-ink turns every tint solid black, so there the track is only a hairline. */
const ProgressLine: React.FC<{ percent: number; className?: string }> = ({
  percent,
  className,
}) => (
  <span
    aria-hidden='true'
    className={clsx(
      'not-eink:bg-base-content/20 eink:border-base-content eink:border-b block h-1 rounded-full',
      className,
    )}
  >
    <span
      className='not-eink:bg-primary eink:bg-base-content block h-full rounded-full'
      style={{ width: `${percent}%` }}
    />
  </span>
);

export default ProgressLine;
