/**
 * simTelemetry.js
 * ----------------
 * Generates animated mock telemetry for the simulation tab.
 * All values are driven by the physics-like integration loop in useSimRobot.
 * This file only provides default/initial values and helper formatters.
 */

/** Default initial telemetry state */
export const INITIAL_SIM_TELEMETRY = {
  // Pose (world frame, metres / radians)
  x:       0.0,
  y:       0.0,
  theta:   0.0,   // heading in radians

  // Velocity
  linearVel:  0.0,  // m/s
  angularVel: 0.0,  // rad/s

  // Power
  battery: 87,      // percent (mock — slowly drains when moving)

  // Sensor status
  sensors: {
    ultrasonic: 'nominal',
    camera:     'nominal',
    lidar:      'simulated',
    imu:        'nominal',
  },

  // ROS stack status
  ros: {
    status:        'running',
    nodeCount:     6,
    topicCount:    12,
    serviceCount:  4,
  },

  // Gazebo status
  gazebo: {
    status:   'running',
    realTime: 1.0,      // real-time factor
    simTime:  0.0,      // seconds
  },

  // Behaviour
  behaviour: 'Idle',
};

// ─── Constants ────────────────────────────────────────────────────────────────

/** Physics tick rate (ms) */
export const SIM_TICK_MS = 50;

/** Max linear speed (m/s) for the simulated robot */
export const SIM_MAX_LINEAR  = 0.5;
/** Max angular speed (rad/s) */
export const SIM_MAX_ANGULAR = 1.2;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Format heading in degrees */
export function fmtDeg(radians) {
  const deg = ((radians * 180) / Math.PI) % 360;
  return `${(deg < 0 ? deg + 360 : deg).toFixed(1)}°`;
}

/** Format position to 3 decimal places */
export function fmtPos(val) {
  return `${val.toFixed(3)} m`;
}

/** Format velocity */
export function fmtVel(val) {
  return `${val.toFixed(3)} m/s`;
}

/** Format angular velocity */
export function fmtAngVel(val) {
  return `${val.toFixed(3)} rad/s`;
}

/** Format sim time (seconds → mm:ss.t) */
export function fmtSimTime(seconds) {
  const m  = Math.floor(seconds / 60);
  const s  = Math.floor(seconds % 60);
  const t  = Math.floor((seconds % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${t}`;
}

/** Determine behaviour label from velocity state */
export function behaviourFromVel(linear, angular) {
  if (Math.abs(linear) < 0.01 && Math.abs(angular) < 0.01) return 'Idle';
  if (Math.abs(angular) > 0.05 && Math.abs(linear) < 0.05) return 'Rotating';
  if (linear > 0.01) return 'Moving Forward';
  if (linear < -0.01) return 'Moving Backward';
  return 'Navigating';
}

/** Slowly drain battery while moving */
export function tickBattery(current, moving) {
  if (!moving) return current;
  const drain = 0.001; // % per tick
  return Math.max(0, current - drain);
}
