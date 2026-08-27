/**
 * ROS / rosbridge connection hook — auto-connect on operator dashboard.
 */

import { useCallback, useEffect, useState } from 'react';
import { rosBridge, ROS_BRIDGE_URL } from '../services/rosBridge.js';

export function useRosBridge(enabled = true) {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);
  const [telemetry, setTelemetry] = useState({});

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      await rosBridge.connect();
      setConnected(true);
    } catch (err) {
      setConnected(false);
      setError(err.message || `Cannot reach rosbridge at ${ROS_BRIDGE_URL}`);
    } finally {
      setConnecting(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    connect();
    const unsub = rosBridge.subscribeTelemetry(setTelemetry);

    return () => {
      unsub();
      rosBridge.disconnect();
    };
  }, [enabled, connect]);

  return {
    connected,
    connecting,
    error,
    telemetry,
    bridgeUrl: ROS_BRIDGE_URL,
    reconnect: connect,
    publishCmdVel: rosBridge.publishCmdVel.bind(rosBridge),
    publishMode: rosBridge.publishMode.bind(rosBridge),
  };
}
