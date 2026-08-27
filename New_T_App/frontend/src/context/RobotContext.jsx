import { createContext, useContext, useMemo } from 'react';
import { useRobotTelemetry } from '../hooks/useRobotTelemetry.js';

const RobotContext = createContext(null);

export function RobotProvider({ enabled = true, children }) {
  const telemetry = useRobotTelemetry(enabled);

  const value = useMemo(() => {
    return {
      telemetry,
      status: telemetry.status,
      connected: telemetry.wifiConnected,
      lastUpdate: telemetry.lastUpdate,
      error: telemetry.error,
      storedEntries: telemetry.storedEntries,
      refresh: telemetry.refresh,
    };
  }, [telemetry]);

  return <RobotContext.Provider value={value}>{children}</RobotContext.Provider>;
}

export function useRobot() {
  const ctx = useContext(RobotContext);
  if (!ctx) {
    throw new Error('useRobot must be used within RobotProvider');
  }
  return ctx;
}

