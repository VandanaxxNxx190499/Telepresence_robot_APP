/**
 * mockRosService.js
 * ------------------
 * Simulates a ROS2 / rosbridge communication layer for the Gazebo simulation tab.
 * All topics mirror real ROS2 message types so the real rosbridge_server can
 * replace this module later with a one-line import swap.
 *
 * Topics supported:
 *   /cmd_vel   geometry_msgs/Twist
 *   /odom      nav_msgs/Odometry
 *   /scan      sensor_msgs/LaserScan
 *   /map       nav_msgs/OccupancyGrid  (metadata only)
 *   /tf        tf2_msgs/TFMessage      (simplified)
 */

// ─── Tiny EventEmitter ────────────────────────────────────────────────────────
class EventEmitter {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this._listeners = new Map();
  }

  on(event, fn) {
    if (!this._listeners.has(event)) this._listeners.set(event, new Set());
    this._listeners.get(event).add(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    this._listeners.get(event)?.delete(fn);
  }

  emit(event, payload) {
    this._listeners.get(event)?.forEach((fn) => fn(payload));
  }
}

// ─── Topic Registry ───────────────────────────────────────────────────────────
export const SIM_TOPICS = {
  CMD_VEL: '/cmd_vel',
  ODOM:    '/odom',
  SCAN:    '/scan',
  MAP:     '/map',
  TF:      '/tf',
};

// ─── Mock ROS Service ─────────────────────────────────────────────────────────
class MockRosService extends EventEmitter {
  constructor() {
    super();
    this.connected = true;           // mock is always "connected"
    this.status    = 'active';       // 'active' | 'paused' | 'stopped'

    /** Latest published messages, keyed by topic */
    this._state = {
      [SIM_TOPICS.CMD_VEL]: this._zeroCmdVel(),
      [SIM_TOPICS.ODOM]:    this._zeroOdom(),
      [SIM_TOPICS.SCAN]:    this._emptyScan(),
      [SIM_TOPICS.MAP]:     this._mapMeta(),
      [SIM_TOPICS.TF]:      this._tfTree(),
    };

    /** Frequency tracking (publishes per second) */
    this._freqCounters = Object.fromEntries(
      Object.values(SIM_TOPICS).map((t) => [t, 0])
    );
    this._freqHz = Object.fromEntries(
      Object.values(SIM_TOPICS).map((t) => [t, 0])
    );

    // Update Hz counters every second
    this._freqTimer = setInterval(() => {
      for (const topic of Object.values(SIM_TOPICS)) {
        this._freqHz[topic]  = this._freqCounters[topic];
        this._freqCounters[topic] = 0;
      }
      this.emit('freq', { ...this._freqHz });
    }, 1000);
  }

  // ── Publishers ──────────────────────────────────────────────────────────────

  /**
   * Publish a /cmd_vel message (called by sim teleop controls).
   * @param {number} linear  m/s
   * @param {number} angular rad/s
   */
  publishCmdVel(linear, angular) {
    const msg = {
      linear:  { x: linear,  y: 0, z: 0 },
      angular: { x: 0, y: 0, z: angular },
    };
    this._publish(SIM_TOPICS.CMD_VEL, msg);
  }

  /** Update odometry from the physics tick */
  updateOdom(x, y, theta, linVel, angVel) {
    const msg = {
      pose: {
        pose: {
          position:    { x, y, z: 0 },
          orientation: this._eulerToQuat(0, 0, theta),
        },
      },
      twist: {
        twist: {
          linear:  { x: linVel, y: 0, z: 0 },
          angular: { x: 0, y: 0, z: angVel },
        },
      },
    };
    this._publish(SIM_TOPICS.ODOM, msg);
  }

  /** Update mock LaserScan (360 random ranges simulating obstacles) */
  updateScan(x, y) {
    const ranges = Array.from({ length: 360 }, (_, i) => {
      // Simulate a wall at ~2 m with noise
      const angle = (i * Math.PI) / 180;
      const base  = 2.0 + 0.3 * Math.sin(3 * angle + x * 0.5 + y * 0.3);
      return Math.max(0.1, base + (Math.random() - 0.5) * 0.05);
    });
    this._publish(SIM_TOPICS.SCAN, {
      angle_min:      0,
      angle_max:      2 * Math.PI,
      angle_increment: Math.PI / 180,
      range_min:      0.1,
      range_max:      10.0,
      ranges,
    });
  }

  /** Update TF transforms */
  updateTF(x, y, theta) {
    this._publish(SIM_TOPICS.TF, {
      transforms: [
        { header: { frame_id: 'map' },    child_frame_id: 'odom',         translation: { x: 0, y: 0, z: 0 } },
        { header: { frame_id: 'odom' },   child_frame_id: 'base_link',    translation: { x, y, z: 0 } },
        { header: { frame_id: 'base_link' }, child_frame_id: 'camera_link', translation: { x: 0, y: 0, z: 0.5 } },
        { header: { frame_id: 'base_link' }, child_frame_id: 'laser',       translation: { x: 0.1, y: 0, z: 0.2 } },
      ],
    });
  }

  // ── Subscribers ─────────────────────────────────────────────────────────────

  /**
   * Subscribe to a topic.
   * @param {string}   topic
   * @param {Function} callback  (msg) => void
   * @returns {Function} unsubscribe
   */
  subscribe(topic, callback) {
    return this.on(topic, callback);
  }

  /** @returns {object} latest message for topic */
  getLatest(topic) {
    return this._state[topic];
  }

  /** @returns {object} hz map */
  getFrequencies() {
    return { ...this._freqHz };
  }

  // ── Lifecycle ────────────────────────────────────────────────────────────────

  reset() {
    this.publishCmdVel(0, 0);
  }

  destroy() {
    clearInterval(this._freqTimer);
    this._listeners.clear();
  }

  // ── Private ──────────────────────────────────────────────────────────────────

  _publish(topic, msg) {
    this._state[topic] = msg;
    this._freqCounters[topic]++;
    this.emit(topic, msg);
  }

  _zeroCmdVel() {
    return { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } };
  }

  _zeroOdom() {
    return {
      pose:  { pose: { position: { x: 0, y: 0, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } } },
      twist: { twist: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } } },
    };
  }

  _emptyScan() {
    return { angle_min: 0, angle_max: 2 * Math.PI, ranges: [] };
  }

  _mapMeta() {
    return {
      info: { width: 100, height: 100, resolution: 0.05, origin: { position: { x: -2.5, y: -2.5, z: 0 } } },
      status: 'building',
    };
  }

  _tfTree() {
    return { transforms: [] };
  }

  /** Convert euler angles to quaternion (simplified, roll=pitch=0) */
  _eulerToQuat(roll, pitch, yaw) {
    const cy = Math.cos(yaw / 2);
    const sy = Math.sin(yaw / 2);
    return { x: 0, y: 0, z: sy, w: cy };
  }
}

/** Singleton instance — import this everywhere */
export const mockRos = new MockRosService();
export default mockRos;
