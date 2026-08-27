/**
 * Robot motor control — fire-and-forget HTTP for low latency.
 * Ultrasonic safety blocks forward when obstacle is detected (all modes).
 */

import { useCallback, useEffect, useState } from 'react';
import { robotApi } from '../services/robotApi.js';
import { OBSTACLE_STOP_CM } from '../utils/constants.js';

export function useRobotControls({
  isAutoMode = false,
  distance = null,
  obstacle = false,
} = {}) {
  const [lastCommand, setLastCommand] = useState(null);
  const [activeMotion, setActiveMotion] = useState(null);

  const canManualMove = !isAutoMode;
  const blockForward =
    obstacle || (distance != null && distance < OBSTACLE_STOP_CM);

  const runStop = useCallback(() => {
    setLastCommand('stop');
    setActiveMotion(null);
    robotApi.stop().catch((err) => console.error('[robot] stop failed', err));
  }, []);

  const runMove = useCallback(
    (name, fn, { auto = false } = {}) => {
      if (!canManualMove && !auto) return;

      if (name === 'forward' && blockForward) {
        runStop();
        return;
      }

      setLastCommand(name);
      setActiveMotion(name);
      fn().catch((err) => console.error(`[robot] ${name} failed`, err));
    },
    [canManualMove, blockForward, runStop]
  );

  // Auto-stop when obstacle detected while moving forward
  useEffect(() => {
    if (blockForward && activeMotion === 'forward') {
      runStop();
    }
  }, [blockForward, activeMotion, runStop]);

  const forward = useCallback(
    (opts) => runMove('forward', robotApi.forward, opts),
    [runMove]
  );
  const backward = useCallback(
    (opts) => runMove('backward', robotApi.backward, opts),
    [runMove]
  );
  const left = useCallback((opts) => runMove('left', robotApi.left, opts), [runMove]);
  const right = useCallback((opts) => runMove('right', robotApi.right, opts), [runMove]);

  const stop = useCallback(() => runStop(), [runStop]);
  const emergencyStop = useCallback(() => runStop(), [runStop]);

  const setSpeed = useCallback((value) => {
    setLastCommand('speed');
    robotApi.setSpeed(value).catch((err) => console.error('[robot] speed failed', err));
  }, []);

  const enableAutonomous = useCallback(() => {
    setLastCommand('auto_on');
    robotApi.autoOn().catch((err) => console.error('[robot] auto_on failed', err));
  }, []);

  const disableAutonomous = useCallback(() => {
    setLastCommand('auto_off');
    robotApi.autoOff().catch((err) => console.error('[robot] auto_off failed', err));
  }, []);

  return {
    lastCommand,
    activeMotion,
    canManualMove,
    blockForward,
    forward,
    backward,
    left,
    right,
    stop,
    emergencyStop,
    setSpeed,
    enableAutonomous,
    disableAutonomous,
  };
}
