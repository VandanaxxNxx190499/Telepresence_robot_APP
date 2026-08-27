/**
 * Polls ESP /status via laptop proxy. Logs snapshots for storage on laptop.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { robotApi } from '../services/robotApi.js';
import { TELEMETRY_POLL_MS } from '../utils/constants.js';

const DEFAULT_STATUS = {
  distance: null,
  obstacle: false,
  speed: null,
  mode: 'MANUAL',
  state: 'STOPPED',
};

async function logTelemetrySnapshot(status) {
  try {
    await fetch('/api/telemetry/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(status),
    });
  } catch {
    /* backend may be unavailable in direct-ESP mode */
  }
}

export function useRobotTelemetry(enabled = true) {
  const [status, setStatus] = useState(DEFAULT_STATUS);
  const [wifiConnected, setWifiConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [error, setError] = useState(null);
  const [storedEntries, setStoredEntries] = useState(0);
  const intervalRef = useRef(null);
  const logCounterRef = useRef(0);

  const poll = useCallback(async () => {
    try {
      const data = await robotApi.getStatus();
      setStatus(data);
      setWifiConnected(true);
      setError(null);
      setLastUpdate(Date.now());

      logCounterRef.current += 1;
      if (logCounterRef.current % 10 === 0) {
        logTelemetrySnapshot(data);
        try {
          const res = await fetch('/api/telemetry/recent?limit=1');
          if (res.ok) {
            const json = await res.json();
            setStoredEntries(json.stats?.entries ?? 0);
          }
        } catch {
          /* ignore */
        }
      }
    } catch (err) {
      setWifiConnected(false);
      setError(err.message || 'Robot unreachable');
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return undefined;
    }

    poll();
    intervalRef.current = setInterval(poll, TELEMETRY_POLL_MS);
    return () => clearInterval(intervalRef.current);
  }, [enabled, poll]);

  const isAutoMode =
    status.mode === 'AUTO' ||
    status.mode === 'AUTONOMOUS' ||
    status.mode === 'AUTOMATIC';

  return {
    status,
    wifiConnected,
    lastUpdate,
    error,
    storedEntries,
    isAutoMode,
    refresh: poll,
  };
}
