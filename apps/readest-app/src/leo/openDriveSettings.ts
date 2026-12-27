import { useSettingsStore } from '@/store/settingsStore';

/** Opens the Google Drive page, which is still upstream's. */
export const openDriveSettings = () => {
  const { setRequestedPanel, setRequestedSubPage, setSettingsDialogOpen } =
    useSettingsStore.getState();
  // The settings entry picks its screen as it mounts, so close Leo's panel first.
  setSettingsDialogOpen(false);
  setRequestedPanel('Integrations');
  setRequestedSubPage('gdrive');
  setTimeout(() => setSettingsDialogOpen(true));
};
