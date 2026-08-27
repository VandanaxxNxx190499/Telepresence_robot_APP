/**
 * SimContext.jsx
 * ---------------
 * React context providing simulation state to all child components.
 * Keeps simulation state fully isolated from the real robot stack.
 */

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useSimRobot }   from '../hooks/useSimRobot.js';
import { useAIModules }  from '../hooks/useAIModules.js';
import { mockRos }       from '../services/simulation/mockRosService.js';

const SimContext = createContext(null);

/** Maximum number of log entries to retain */
const MAX_LOGS = 150;

let _logSeq = 0;
function makeLog(level, msg) {
  return { id: ++_logSeq, ts: Date.now(), level, msg };
}

export function SimProvider({ children }) {
  const simRobot = useSimRobot();
  const aiModules = useAIModules();

  // ── Sim Logs ─────────────────────────────────────────────────────────────────
  const [logs, setLogs] = useState([
    makeLog('info',  'Simulation initialised'),
    makeLog('info',  'ROS2 mock node started'),
    makeLog('info',  'Gazebo physics engine running'),
    makeLog('info',  'Publishing /odom at 20 Hz'),
    makeLog('info',  'Publishing /scan at 10 Hz'),
    makeLog('info',  'Publishing /tf  at 10 Hz'),
    makeLog('warn',  'Real ROS bridge not connected — using mock data'),
    makeLog('info',  'Ready for teleoperation'),
  ]);

  const addLog = useCallback((level, msg) => {
    setLogs((prev) => {
      const next = [...prev, makeLog(level, msg)];
      return next.length > MAX_LOGS ? next.slice(next.length - MAX_LOGS) : next;
    });
  }, []);

  // ── ROS topic subscriptions for log events ─────────────────────────────────
  useEffect(() => {
    // Log when cmd_vel changes significantly
    let lastLin = 0;
    const unsub = mockRos.subscribe('/cmd_vel', (msg) => {
      const lin = msg.linear?.x ?? 0;
      if (Math.abs(lin - lastLin) > 0.05) {
        lastLin = lin;
        const label = lin > 0.01 ? 'FORWARD' : lin < -0.01 ? 'BACKWARD' : 'STOP';
        addLog('info', `/cmd_vel → ${label}  (lin=${lin.toFixed(2)}, ang=${(msg.angular?.z ?? 0).toFixed(2)})`);
      }
    });
    return unsub;
  }, [addLog]);

  // Log AI module state changes
  const prevAiRef = useRef(aiModules.states);
  useEffect(() => {
    const prev = prevAiRef.current;
    for (const [id, state] of Object.entries(aiModules.states)) {
      if (prev[id] !== state) {
        const label = id.replace(/_/g, ' ');
        addLog(
          state === 'error' ? 'error' : state === 'running' ? 'info' : 'info',
          `AI module "${label}" → ${state.toUpperCase()}`
        );
      }
    }
    prevAiRef.current = aiModules.states;
  }, [aiModules.states, addLog]);

  // ── ROS frequencies ───────────────────────────────────────────────────────
  const [rosFreq, setRosFreq] = useState({});
  useEffect(() => {
    const unsub = mockRos.on('freq', setRosFreq);
    return unsub;
  }, []);

  return (
    <SimContext.Provider value={{ simRobot, aiModules, logs, addLog, rosFreq }}>
      {children}
    </SimContext.Provider>
  );
}

/** @returns {{ simRobot: ReturnType<typeof useSimRobot>, aiModules: ReturnType<typeof useAIModules>, logs: object[], addLog: Function, rosFreq: object }} */
export function useSim() {
  const ctx = useContext(SimContext);
  if (!ctx) throw new Error('useSim must be used inside <SimProvider>');
  return ctx;
}
