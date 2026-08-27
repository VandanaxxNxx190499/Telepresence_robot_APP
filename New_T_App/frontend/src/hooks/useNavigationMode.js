/**
 * Navigation mode state — syncs with vision server and ROS.
 */

import { useCallback, useState } from 'react';
import { NAVIGATION_MODES } from '../utils/constants.js';

export function useNavigationMode({ rosPublishMode, onEspAutoOn, onEspAutoOff }) {
  const [mode, setMode] = useState(NAVIGATION_MODES.MANUAL);

  const setNavigationMode = useCallback(
    async (newMode) => {
      setMode(newMode);

      try {
        await fetch('/api/vision/mode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: newMode }),
        });
      } catch {
        /* vision offline */
      }

      rosPublishMode?.(newMode);

      if (newMode === NAVIGATION_MODES.MANUAL) {
        onEspAutoOff?.();
      } else {
        onEspAutoOn?.();
      }
    },
    [rosPublishMode, onEspAutoOn, onEspAutoOff]
  );

  const isManual = mode === NAVIGATION_MODES.MANUAL;
  const isAutoMode = !isManual;

  return { mode, setNavigationMode, isManual, isAutoMode };
}
