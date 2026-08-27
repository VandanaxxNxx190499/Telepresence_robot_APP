/**
 * Direction pad — hold to move with keepalive (same as keyboard).
 */

import { useRef } from 'react';
import { motion } from 'framer-motion';
import { KEYBOARD_KEEPALIVE_MS } from '../../utils/constants.js';

const BTNS = [
  { id: 'up', dir: 'forward', label: '↑', className: 'col-start-2 row-start-1' },
  { id: 'left', dir: 'left', label: '←', className: 'col-start-1 row-start-2' },
  { id: 'down', dir: 'backward', label: '↓', className: 'col-start-2 row-start-2' },
  { id: 'right', dir: 'right', label: '→', className: 'col-start-3 row-start-2' },
];

export function DirectionPad({
  onForward,
  onBackward,
  onLeft,
  onRight,
  onStop,
  disabled,
  activeState,
}) {
  const keepaliveRef = useRef(null);
  const activeDirRef = useRef(null);

  const handlers = {
    forward: onForward,
    backward: onBackward,
    left: onLeft,
    right: onRight,
  };

  const activeMap = {
    FORWARD: 'forward',
    BACKWARD: 'backward',
    LEFT: 'left',
    RIGHT: 'right',
  };
  const activeDir = activeMap[activeState];

  const clearKeepalive = () => {
    if (keepaliveRef.current) {
      clearInterval(keepaliveRef.current);
      keepaliveRef.current = null;
    }
    activeDirRef.current = null;
  };

  const startHold = (dir) => {
    if (disabled) return;
    const fn = handlers[dir];
    if (!fn) return;

    clearKeepalive();
    activeDirRef.current = dir;
    fn();
    keepaliveRef.current = setInterval(() => {
      fn({ keepalive: true });
    }, KEYBOARD_KEEPALIVE_MS);
  };

  const endHold = () => {
    if (disabled) return;
    clearKeepalive();
    onStop?.();
  };

  const bind = (dir) => ({
    onMouseDown: () => startHold(dir),
    onMouseUp: endHold,
    onMouseLeave: () => {
      if (activeDirRef.current === dir) endHold();
    },
    onTouchStart: (e) => {
      e.preventDefault();
      startHold(dir);
    },
    onTouchEnd: (e) => {
      e.preventDefault();
      endHold();
    },
  });

  return (
    <div className="mx-auto grid max-w-[160px] grid-cols-3 gap-2">
      {BTNS.map(({ id, dir, label, className }) => (
        <motion.button
          key={id}
          type="button"
          disabled={disabled}
          className={`tele-dir-btn aspect-square text-xl font-bold ${className} ${
            activeDir === dir ? 'tele-dir-btn-active' : ''
          }`}
          {...bind(dir)}
        >
          {label}
        </motion.button>
      ))}
    </div>
  );
}
