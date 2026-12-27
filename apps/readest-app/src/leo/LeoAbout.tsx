import Image from 'next/image';
import React from 'react';
import Link from '@/components/Link';
import { useTranslation } from '@/hooks/useTranslation';
import { getAppVersion } from '@/utils/version';

/** Leo's own version; raise it with each build worth telling apart. */
const LEO_VERSION = '0.4.0';
const SOURCE_URL = 'https://github.com/ducanh09hy-pleo/readest';
const PRIVACY_URL = 'https://ducanh09hy-pleo.github.io/readest/privacy.html';
const UPSTREAM_URL = 'https://github.com/readest/readest';
const LICENSE_URL = 'https://www.gnu.org/licenses/agpl-3.0.html';

const linkClass = 'underline underline-offset-4';

const LeoAbout: React.FC<{ webView: string }> = ({ webView }) => {
  const _ = useTranslation();
  const points: [string, string][] = [
    [_('Easy on the page'), _('Nine paper themes, fifteen fonts, one short settings panel.')],
    [
      _('In step on every device'),
      _('Books, highlights and progress sync through your own Google Drive.'),
    ],
    [_('Yours alone'), _('No account, no ads, no usage tracking.')],
  ];

  return (
    <div className='mx-auto flex max-w-md flex-col gap-8 px-6 pb-10 pt-4'>
      <div className='flex flex-col items-center gap-3 text-center'>
        <Image src='/icon.png' alt='' width={96} height={96} className='h-24 w-24' />
        <h2 className='text-2xl font-bold'>Leo Reader</h2>
        <p className='text-base-content/80 text-[15px]'>
          {_('A quiet place to read EPUB and PDF books.')}
        </p>
        <p className='text-base-content/75 select-text text-[13px]'>
          {_('Version {{version}}', { version: LEO_VERSION })}
        </p>
      </div>

      <dl className='flex flex-col gap-4'>
        {points.map(([title, text]) => (
          <div key={title}>
            <dt className='text-[15px] font-semibold'>{title}</dt>
            <dd className='text-base-content/80 text-sm'>{text}</dd>
          </div>
        ))}
      </dl>

      <div className='border-base-content/20 text-base-content/75 flex flex-col gap-3 border-t pt-5 text-[13px]'>
        <p>
          {_('Leo Reader is a personal, modified version of Readest.')}{' '}
          <Link href={UPSTREAM_URL} className={linkClass}>
            Readest
          </Link>{' '}
          {getAppVersion()} © Bilingify LLC.
        </p>
        <p>
          {_('Free software, provided without warranty, under the')}{' '}
          <Link href={LICENSE_URL} className={linkClass}>
            GNU AGPL v3
          </Link>
          .
        </p>
        <p className='flex flex-wrap gap-x-5 gap-y-2'>
          <Link href={SOURCE_URL} className={linkClass}>
            {_('Source Code')}
          </Link>
          <Link href={PRIVACY_URL} className={linkClass}>
            {_('Privacy Policy')}
          </Link>
        </p>
        <p className='select-text'>{webView}</p>
      </div>
    </div>
  );
};

export default LeoAbout;
