import { useEffect, useRef } from 'react';
import { useEnv } from '@/context/EnvContext';
import { useDeviceControlStore } from '@/store/deviceStore';
import { eventDispatcher } from '@/utils/event';

/** Android's Back button steps out of a part of the screen instead of the app. */
export const useBackKey = (active: boolean, onBack: () => void) => {
  const { appService } = useEnv();
  const { acquireBackKeyInterception, releaseBackKeyInterception } = useDeviceControlStore();
  const latest = useRef(onBack);
  latest.current = onBack;
  const enabled = active && !!appService?.isAndroidApp;

  useEffect(() => {
    if (!enabled) return;
    const handleKey = (event: CustomEvent) => {
      if (event.detail.keyName !== 'Back') return false;
      latest.current();
      return true;
    };
    acquireBackKeyInterception();
    eventDispatcher.onSync('native-key-down', handleKey);
    return () => {
      releaseBackKeyInterception();
      eventDispatcher.offSync('native-key-down', handleKey);
    };
  }, [enabled, acquireBackKeyInterception, releaseBackKeyInterception]);
};
