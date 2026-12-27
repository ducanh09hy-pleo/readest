import React from 'react';
import MenuItem from '@/components/MenuItem';
import { useEnv } from '@/context/EnvContext';
import { saveSysSettings } from '@/helpers/settings';
import { useTranslation } from '@/hooks/useTranslation';
import { useSettingsStore } from '@/store/settingsStore';
import { LibrarySortByType } from '@/types/settings';

/** Four orders, each with the one direction that makes sense for it. */
const LeoSortMenu: React.FC = () => {
  const _ = useTranslation();
  const { envConfig } = useEnv();
  const { settings } = useSettingsStore();
  const orders = [
    { by: LibrarySortByType.Updated, ascending: false, label: _('Recently Read') },
    { by: LibrarySortByType.Created, ascending: false, label: _('Recently Added') },
    { by: LibrarySortByType.Title, ascending: true, label: _('Title') },
    { by: LibrarySortByType.Author, ascending: true, label: _('Author') },
  ];
  const pick = async (by: LibrarySortByType, ascending: boolean) => {
    await saveSysSettings(envConfig, 'librarySortCustom', false);
    await saveSysSettings(envConfig, 'librarySortByAuto', false);
    await saveSysSettings(envConfig, 'librarySortOrder', []);
    await saveSysSettings(envConfig, 'librarySortBy', by);
    await saveSysSettings(envConfig, 'librarySortAscending', ascending);
  };
  return (
    <MenuItem label={_('Sort By')}>
      <ul className='ms-0 flex flex-col ps-0 before:hidden'>
        {orders.map(({ by, ascending, label }) => (
          <MenuItem
            key={by}
            label={label}
            toggled={settings.librarySortBy === by}
            onClick={() => void pick(by, ascending)}
          />
        ))}
      </ul>
    </MenuItem>
  );
};

export default LeoSortMenu;
