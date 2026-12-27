import React, { useState } from 'react';
import SettingsDialog from '@/components/settings/SettingsDialog';
import { useSettingsStore } from '@/store/settingsStore';
import { LEO_MINIMAL } from './minimal';
import LeoSettingsPanel from './LeoSettingsPanel';

/**
 * Leo's panel, except for the pages it links to (Google Drive), which are
 * still upstream's and open by name.
 */
const SettingsEntry: React.FC<{ bookKey: string }> = ({ bookKey }) => {
  const requestedPanel = useSettingsStore((s) => s.requestedPanel);
  const [isUpstream] = useState(() => !LEO_MINIMAL || requestedPanel === 'Integrations');
  return isUpstream ? <SettingsDialog bookKey={bookKey} /> : <LeoSettingsPanel bookKey={bookKey} />;
};

export default SettingsEntry;
