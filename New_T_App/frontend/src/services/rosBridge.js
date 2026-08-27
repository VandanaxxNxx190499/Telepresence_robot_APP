/**
 * Lightweight rosbridge WebSocket client (no roslib dependency).
 * Subscribes to vision, SLAM, ultrasonic, and navigation topics.
 */

export const ROS_BRIDGE_URL = import.meta.env.VITE_ROS_BRIDGE_URL || 'ws://localhost:9090';

export const ROS_TOPICS = {
  CMD_VEL: '/cmd_vel',
  ULTRASONIC_FRONT: '/ultrasonic/front',
  ULTRASONIC_LEFT: '/ultrasonic/left',
  ULTRASONIC_RIGHT: '/ultrasonic/right',
  ROBOT_MODE: '/robot_mode',
  MODE_SET: '/telepresence/mode_set',
  PERSON_BBOX: '/telepresence/person_bbox',
  HEAD_POSE: '/telepresence/head_pose',
  NAV_COMMAND: '/telepresence/nav_command',
  SLAM_STATUS: '/telepresence/slam_status',
  SLAM_POSE: '/orb_slam3/camera_pose',
};

class RosBridgeClient {
  constructor() {
    /** @type {WebSocket | null} */
    this.ws = null;
    this.connected = false;
    /** @type {Map<string, Set<(msg: unknown) => void>>} */
    this.subscribers = new Map();
    /** @type {Set<(payload: object) => void>} */
    this.telemetryListeners = new Set();
    this.lastTelemetry = {};
    this._connectPromise = null;
  }

  connect(url = ROS_BRIDGE_URL) {
    if (this.ws?.readyState === WebSocket.OPEN) return Promise.resolve(true);
    if (this._connectPromise) return this._connectPromise;

    this._connectPromise = new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
        this._connectPromise = null;
        this._subscribeDefaults();
        resolve(true);
      };

      ws.onerror = () => {
        this.connected = false;
        this._connectPromise = null;
        reject(new Error(`Cannot connect to rosbridge at ${url}`));
      };

      ws.onclose = () => {
        this.connected = false;
        this._connectPromise = null;
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.op === 'publish' && data.topic) {
            this._dispatch(data.topic, data.msg);
          }
        } catch {
          /* ignore */
        }
      };
    });

    return this._connectPromise;
  }

  _send(payload) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  subscribe(topic, type, callback) {
    if (!this.subscribers.has(topic)) {
      this.subscribers.set(topic, new Set());
      this._send({ op: 'subscribe', topic, type });
    }
    this.subscribers.get(topic).add(callback);
    return () => {
      const set = this.subscribers.get(topic);
      set?.delete(callback);
      if (set?.size === 0) {
        this.subscribers.delete(topic);
        this._send({ op: 'unsubscribe', topic });
      }
    };
  }

  publish(topic, type, msg) {
    this._send({ op: 'publish', topic, type, msg });
  }

  _dispatch(topic, msg) {
    this.subscribers.get(topic)?.forEach((cb) => cb(msg));

    if (topic === ROS_TOPICS.ULTRASONIC_FRONT && msg?.range != null) {
      const cm = Math.round(msg.range * 100);
      this.emitTelemetry({ distance: cm, obstacle: cm < 25, source: 'ros' });
    }

    if (topic === ROS_TOPICS.ROBOT_MODE && msg?.data) {
      this.emitTelemetry({ mode: msg.data.toUpperCase(), source: 'ros' });
    }

    if (topic === ROS_TOPICS.PERSON_BBOX && msg) {
      this.emitTelemetry({
        person: { x: msg.x, y: msg.y, area: msg.z, width: Math.sqrt(msg.z), height: Math.sqrt(msg.z) },
        source: 'ros',
      });
    }

    if (topic === ROS_TOPICS.HEAD_POSE && msg) {
      this.emitTelemetry({
        headPose: { yaw: msg.x, pitch: msg.y, roll: msg.z, face_detected: true },
        source: 'ros',
      });
    }

    if (topic === ROS_TOPICS.NAV_COMMAND && msg?.data) {
      try {
        this.emitTelemetry({ navigation: JSON.parse(msg.data), source: 'ros' });
      } catch {
        /* ignore */
      }
    }

    if (topic === ROS_TOPICS.SLAM_STATUS && msg?.data) {
      try {
        this.emitTelemetry({ slam: JSON.parse(msg.data), source: 'ros' });
      } catch {
        /* ignore */
      }
    }
  }

  _subscribeDefaults() {
    this.subscribe(ROS_TOPICS.ULTRASONIC_FRONT, 'sensor_msgs/Range', () => {});
    this.subscribe(ROS_TOPICS.ULTRASONIC_LEFT, 'sensor_msgs/Range', () => {});
    this.subscribe(ROS_TOPICS.ULTRASONIC_RIGHT, 'sensor_msgs/Range', () => {});
    this.subscribe(ROS_TOPICS.ROBOT_MODE, 'std_msgs/String', () => {});
    this.subscribe(ROS_TOPICS.PERSON_BBOX, 'geometry_msgs/Point', () => {});
    this.subscribe(ROS_TOPICS.HEAD_POSE, 'geometry_msgs/Vector3', () => {});
    this.subscribe(ROS_TOPICS.NAV_COMMAND, 'std_msgs/String', () => {});
    this.subscribe(ROS_TOPICS.SLAM_STATUS, 'std_msgs/String', () => {});
  }

  emitTelemetry(partial) {
    this.lastTelemetry = { ...this.lastTelemetry, ...partial, ts: Date.now() };
    this.telemetryListeners.forEach((cb) => cb(this.lastTelemetry));
  }

  subscribeTelemetry(callback) {
    this.telemetryListeners.add(callback);
    if (Object.keys(this.lastTelemetry).length) callback(this.lastTelemetry);
    return () => this.telemetryListeners.delete(callback);
  }

  publishMode(mode) {
    this.publish(ROS_TOPICS.MODE_SET, 'std_msgs/String', { data: mode });
    this.publish(ROS_TOPICS.ROBOT_MODE, 'std_msgs/String', { data: mode });
  }

  publishCmdVel(linear, angular) {
    this.publish(ROS_TOPICS.CMD_VEL, 'geometry_msgs/Twist', {
      linear: { x: linear, y: 0, z: 0 },
      angular: { x: 0, y: 0, z: angular },
    });
  }

  disconnect() {
    this.ws?.close();
    this.ws = null;
    this.connected = false;
    this.subscribers.clear();
  }
}

export const rosBridge = new RosBridgeClient();
export default rosBridge;
