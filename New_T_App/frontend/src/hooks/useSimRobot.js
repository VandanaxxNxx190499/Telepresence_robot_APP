/**
 * useSimRobot.js
 * ---------------
 * Central hook for the Gazebo simulation tab.
 * Runs a physics integration loop (SIM_TICK_MS interval) and keeps
 * the simulated robot pose + telemetry in sync with mockRosService.
 *
 * COMPLETELY INDEPENDENT of RobotContext / ESP8266 stack.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { mockRos } from '../services/simulation/mockRosService.js';
import {
  INITIAL_SIM_TELEMETRY,
  SIM_TICK_MS,
  SIM_MAX_LINEAR,
  SIM_MAX_ANGULAR,
  behaviourFromVel,
  tickBattery,
} from '../services/simulation/simTelemetry.js';

export function useSimRobot() {
  const [telemetry, setTelemetry] = useState(INITIAL_SIM_TELEMETRY);
  const [running, setRunning]     = useState(true);
  const [speed, setSpeed]         = useState(1.0); // multiplier: 1x, 2x, 5x

  // Command ref — set by sendCmd, read by physics tick
  const cmdRef = useRef({ linear: 0, angular: 0 });

  // Physics state refs (avoid re-renders on every tick)
  const physRef = useRef({
    x:      INITIAL_SIM_TELEMETRY.x,
    y:      INITIAL_SIM_TELEMETRY.y,
    theta:  INITIAL_SIM_TELEMETRY.theta,
    simTime: 0,
    battery: INITIAL_SIM_TELEMETRY.battery,
  });

  // ── Physics loop ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!running) return;

    const dt = SIM_TICK_MS / 1000; // seconds per tick

    const tick = () => {
      const { linear: linCmd, angular: angCmd } = cmdRef.current;
      const eff = speed; // effective speed multiplier

      // Clamp commands
      const lin = Math.max(-SIM_MAX_LINEAR,  Math.min(SIM_MAX_LINEAR,  linCmd * eff));
      const ang = Math.max(-SIM_MAX_ANGULAR, Math.min(SIM_MAX_ANGULAR, angCmd * eff));

      // Differential-drive kinematics
      const p = physRef.current;
      p.theta  += ang * dt;
      p.x      += lin * Math.cos(p.theta) * dt;
      p.y      += lin * Math.sin(p.theta) * dt;
      p.simTime += dt;

      const moving = Math.abs(lin) > 0.01 || Math.abs(ang) > 0.01;
      p.battery = tickBattery(p.battery, moving);

      // Publish to mock ROS topics
      mockRos.updateOdom(p.x, p.y, p.theta, lin, ang);
      mockRos.updateScan(p.x, p.y);
      mockRos.updateTF(p.x, p.y, p.theta);

      // Update React state (batched every tick)
      setTelemetry((prev) => ({
        ...prev,
        x:          p.x,
        y:          p.y,
        theta:      p.theta,
        linearVel:  lin,
        angularVel: ang,
        battery:    p.battery,
        behaviour:  behaviourFromVel(lin, ang),
        gazebo: {
          ...prev.gazebo,
          simTime:  p.simTime,
          status:   'running',
          realTime: 1.0,
        },
      }));
    };

    const id = setInterval(tick, SIM_TICK_MS);
    return () => clearInterval(id);
  }, [running, speed]);

  // ── Public API ───────────────────────────────────────────────────────────────

  /** Send a velocity command to the simulated robot */
  const sendCmd = useCallback((linear, angular) => {
    cmdRef.current = { linear, angular };
    mockRos.publishCmdVel(linear, angular);
  }, []);

  /** Stop all motion */
  const emergencyStop = useCallback(() => {
    cmdRef.current = { linear: 0, angular: 0 };
    mockRos.publishCmdVel(0, 0);
  }, []);

  /** Reset pose to origin */
  const resetPose = useCallback(() => {
    cmdRef.current   = { linear: 0, angular: 0 };
    physRef.current  = {
      x: 0, y: 0, theta: 0,
      simTime: physRef.current.simTime,
      battery: physRef.current.battery,
    };
    mockRos.publishCmdVel(0, 0);
    setTelemetry((prev) => ({
      ...prev,
      x: 0, y: 0, theta: 0,
      linearVel: 0, angularVel: 0,
      behaviour: 'Idle',
    }));
  }, []);

  const pauseSim  = useCallback(() => { emergencyStop(); setRunning(false); }, [emergencyStop]);
  const resumeSim = useCallback(() => setRunning(true), []);

  return {
    telemetry,
    running,
    speed,
    setSpeed,
    sendCmd,
    emergencyStop,
    resetPose,
    pauseSim,
    resumeSim,
    ros: mockRos,
  };
}
