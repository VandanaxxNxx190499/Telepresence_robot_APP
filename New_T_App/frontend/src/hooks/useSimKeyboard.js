/**
 * useSimKeyboard.js
 * ------------------
 * Keyboard teleoperation hook for the SIMULATION tab only.
 * COMPLETELY INDEPENDENT of useKeyboardTeleop.js (real robot).
 *
 * Bindings:
 *   W / ArrowUp    → forward
 *   S / ArrowDown  → backward
 *   A / ArrowLeft  → turn left
 *   D / ArrowRight → turn right
 *   Space          → stop
 */

import { useEffect, useRef } from 'react';

const KEY_MAP = {
  ArrowUp:    { linear:  1,  angular:  0 },
  ArrowDown:  { linear: -1,  angular:  0 },
  ArrowLeft:  { linear:  0,  angular:  1 },
  ArrowRight: { linear:  0,  angular: -1 },
  w:          { linear:  1,  angular:  0 },
  W:          { linear:  1,  angular:  0 },
  s:          { linear: -1,  angular:  0 },
  S:          { linear: -1,  angular:  0 },
  a:          { linear:  0,  angular:  1 },
  A:          { linear:  0,  angular:  1 },
  d:          { linear:  0,  angular: -1 },
  D:          { linear:  0,  angular: -1 },
  ' ':        { linear:  0,  angular:  0 }, // stop
};

const LINEAR_SPEED  = 0.4; // m/s
const ANGULAR_SPEED = 1.0; // rad/s

/**
 * @param {{ enabled: boolean, onCmd: (linear: number, angular: number) => void }} opts
 */
export function useSimKeyboard({ enabled, onCmd }) {
  const pressedRef = useRef(new Set());
  const animRef    = useRef(null);
  const onCmdRef   = useRef(onCmd);
  onCmdRef.current = onCmd;

  useEffect(() => {
    if (!enabled) {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      pressedRef.current.clear();
      return;
    }

    const computeCmd = () => {
      let lin = 0;
      let ang = 0;
      for (const key of pressedRef.current) {
        const cmd = KEY_MAP[key];
        if (cmd) {
          lin += cmd.linear;
          ang += cmd.angular;
        }
      }
      // Clamp
      lin = Math.max(-1, Math.min(1, lin));
      ang = Math.max(-1, Math.min(1, ang));
      onCmdRef.current(lin * LINEAR_SPEED, ang * ANGULAR_SPEED);
    };

    const loop = () => {
      computeCmd();
      animRef.current = requestAnimationFrame(loop);
    };

    const onKeyDown = (e) => {
      if (KEY_MAP[e.key] === undefined) return;
      // Don't hijack input elements
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      e.preventDefault();
      if (e.key === ' ') {
        // Stop immediately
        pressedRef.current.clear();
        onCmdRef.current(0, 0);
        return;
      }
      pressedRef.current.add(e.key);
    };

    const onKeyUp = (e) => {
      pressedRef.current.delete(e.key);
      if (pressedRef.current.size === 0) {
        onCmdRef.current(0, 0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup',   onKeyUp);
    animRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup',   onKeyUp);
      if (animRef.current) cancelAnimationFrame(animRef.current);
      pressedRef.current.clear();
    };
  }, [enabled]);
}
