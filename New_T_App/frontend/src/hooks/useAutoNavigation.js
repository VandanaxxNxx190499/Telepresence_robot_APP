/**
 * Auto-navigation — continuously sends motor commands while in PERSON_FOLLOW mode.
 * ESP needs repeated HTTP commands (same as keyboard hold keepalive).
 */

import { useEffect, useRef } from 'react';
import { NAVIGATION_MODES, KEYBOARD_KEEPALIVE_MS } from '../utils/constants.js';

export function useAutoNavigation({
  enabled,
  navigationMode,
  navCommand,
  onMove,
  onStop,
}) {
  const lastActionRef = useRef(null);
  const navCommandRef = useRef(navCommand);
  navCommandRef.current = navCommand;

  useEffect(() => {
    if (!enabled || navigationMode === NAVIGATION_MODES.MANUAL) {
      if (lastActionRef.current) {
        onStop();
        lastActionRef.current = null;
      }
      return undefined;
    }

    const tick = () => {
      const cmd = navCommandRef.current;
      if (!cmd?.action) {
        if (lastActionRef.current && lastActionRef.current !== 'stop') {
          onStop();
          lastActionRef.current = 'stop';
        }
        return;
      }

      const { action } = cmd;

      if (action === 'stop') {
        if (lastActionRef.current !== 'stop') {
          onStop();
          lastActionRef.current = 'stop';
        }
        return;
      }

      const map = {
        forward: 'forward',
        backward: 'backward',
        left: 'left',
        right: 'right',
      };
      const mapped = map[action];
      if (mapped) {
        onMove(mapped, {
          auto: true,
          reason: cmd.reason,
          keepalive: lastActionRef.current === mapped,
        });
        lastActionRef.current = mapped;
      }
    };

    tick();
    const id = setInterval(tick, KEYBOARD_KEEPALIVE_MS);

    return () => {
      clearInterval(id);
      onStop();
      lastActionRef.current = null;
    };
  }, [enabled, navigationMode, onMove, onStop]);
}
