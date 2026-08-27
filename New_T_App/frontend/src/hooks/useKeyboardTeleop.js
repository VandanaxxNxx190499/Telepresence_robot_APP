/**
 * Keyboard teleoperation: hold key = continuous movement with keepalive,
 * release = stop. Arrow keys + WASD; Space = stop.
 */

import { useEffect, useRef } from 'react';
import { KEY_BINDINGS, KEYBOARD_KEEPALIVE_MS } from '../utils/constants.js';

export function useKeyboardTeleop({
  enabled,
  isAutoMode,
  onMove,
  onStop,
}) {
  const pressedRef = useRef(new Set());
  const activeKeyRef = useRef(null);
  const keepaliveRef = useRef(null);

  useEffect(() => {
    if (!enabled || isAutoMode) return undefined;

    const isInputFocused = () => {
      const el = document.activeElement;
      if (!el) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
    };

    const clearKeepalive = () => {
      if (keepaliveRef.current) {
        clearInterval(keepaliveRef.current);
        keepaliveRef.current = null;
      }
    };

    const startKeepalive = (action) => {
      clearKeepalive();
      keepaliveRef.current = setInterval(() => {
        onMove(action, { keepalive: true });
      }, KEYBOARD_KEEPALIVE_MS);
    };

    const activateKey = (key) => {
      const action = KEY_BINDINGS[key];
      if (!action || action === 'stop') return;
      activeKeyRef.current = key;
      onMove(action);
      startKeepalive(action);
    };

    const pickNextActiveKey = () => {
      const keys = [...pressedRef.current].filter((k) => KEY_BINDINGS[k] && KEY_BINDINGS[k] !== 'stop');
      if (keys.length === 0) {
        activeKeyRef.current = null;
        clearKeepalive();
        onStop();
        return;
      }
      const next = keys[keys.length - 1];
      if (next !== activeKeyRef.current) {
        activateKey(next);
      }
    };

    const handleKeyDown = (e) => {
      if (isInputFocused()) return;
      const action = KEY_BINDINGS[e.key];
      if (!action) return;

      e.preventDefault();

      if (action === 'stop') {
        pressedRef.current.clear();
        activeKeyRef.current = null;
        clearKeepalive();
        onStop();
        return;
      }

      if (pressedRef.current.has(e.key)) return;
      pressedRef.current.add(e.key);
      activateKey(e.key);
    };

    const handleKeyUp = (e) => {
      const action = KEY_BINDINGS[e.key];
      if (!action) return;
      e.preventDefault();
      pressedRef.current.delete(e.key);
      if (activeKeyRef.current === e.key) {
        pickNextActiveKey();
      }
    };

    const handleBlur = () => {
      pressedRef.current.clear();
      activeKeyRef.current = null;
      clearKeepalive();
      onStop();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      clearKeepalive();
      onStop();
    };
  }, [enabled, isAutoMode, onMove, onStop]);
}
