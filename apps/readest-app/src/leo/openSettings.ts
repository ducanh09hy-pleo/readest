import { useReaderStore } from '@/store/readerStore';
import { useSettingsStore } from '@/store/settingsStore';

/** Opens Leo's panel over a book, with the reader's bars out of the way. */
export const openLeoSettings = (bookKey: string) => {
  const { setSettingsDialogBookKey, setSettingsDialogOpen } = useSettingsStore.getState();
  useReaderStore.getState().setHoveredBookKey('');
  setSettingsDialogBookKey(bookKey);
  setSettingsDialogOpen(true);
};
