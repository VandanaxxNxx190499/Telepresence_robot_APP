/**
 * realRosService.js
 * -----------------
 * rosbridge WebSocket adapter for the simulation dashboard.
 * Mirrors mockRosService's API so the UI can run against mock or real ROS.
 */

export const ROS_BRIDGE_URL =
  import.meta.env.VITE_ROS_BRIDGE_URL || 'ws://localhost:9090';

export const SIM_TOPICS = {
  CMD_VEL: '/cmd_vel',
  ODOM: '/odom',
  SCAN: '/scan',
  MAP: '/map',
  TF: '/tf',
};

export const ROS_TYPES = {
  [SIM_TOPICS.CMD_VEL]: 'geometry_msgs/Twist',
  [SIM_TOPICS.ODOM]: 'nav_msgs/Odometry',
  [SIM_TOPICS.SCAN]: 'sensor_msgs/LaserScan',
  [SIM_TOPICS.MAP]: 'nav_msgs/OccupancyGrid',
  [SIM_TOPICS.TF]: 'tf2_msgs/TFMessage',
};

class EventEmitter {
  constructor() {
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

class RealRosService extends EventEmitter {
  constructor() {
    super();
    this.connected = false;
    this.status = 'disconnected';
    this.ws = null;
    this._connectPromise = null;
    this._subscribed = new Set();
    this._state = Object.fromEntries(Object.values(SIM_TOPICS).map((t) => [t, null]));
    this._freqCounters = Object.fromEntries(Object.values(SIM_TOPICS).map((t) => [t, 0]));
    this._freqHz = Object.fromEntries(Object.values(SIM_TOPICS).map((t) => [t, 0]));

    this._freqTimer = setInterval(() => {
      for (const topic of Object.values(SIM_TOPICS)) {
        this._freqHz[topic] = this._freqCounters[topic];
        this._freqCounters[topic] = 0;
      }
      this.emit('freq', { ...this._freqHz });
    }, 1000);
  }

  connect(url = ROS_BRIDGE_URL) {
    if (this.ws?.readyState === WebSocket.OPEN) return Promise.resolve(true);
    if (this._connectPromise) return this._connectPromise;

    this.status = 'connecting';
    this.emit('status', { connected: false, status: this.status, url });

    this._connectPromise = new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
        this.status = 'connected';
        this._connectPromise = null;
        this._advertiseCmdVel();
        Object.values(SIM_TOPICS)
          .filter((topic) => topic !== SIM_TOPICS.CMD_VEL)
          .forEach((topic) => this._subscribe(topic));
        this.emit('status', { connected: true, status: this.status, url });
        resolve(true);
      };

      ws.onerror = () => {
        this.connected = false;
        this.status = 'error';
        this._connectPromise = null;
        this.emit('status', { connected: false, status: this.status, url });
        reject(new Error(`Cannot connect to rosbridge at ${url}`));
      };

      ws.onclose = () => {
        this.connected = false;
        this.status = 'disconnected';
        this._connectPromise = null;
        this._subscribed.clear();
        this.emit('status', { connected: false, status: this.status, url });
      };

      ws.onmessage = (event) => this._handleMessage(event.data);
    });

    return this._connectPromise;
  }

  _send(payload) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  _advertiseCmdVel() {
    this._send({
      op: 'advertise',
      topic: SIM_TOPICS.CMD_VEL,
      type: ROS_TYPES[SIM_TOPICS.CMD_VEL],
    });
  }

  _subscribe(topic) {
    if (this._subscribed.has(topic)) return;
    this._subscribed.add(topic);
    this._send({
      op: 'subscribe',
      topic,
      type: ROS_TYPES[topic],
      throttle_rate: topic === SIM_TOPICS.SCAN ? 100 : 0,
    });
  }

  _handleMessage(raw) {
    try {
      const data = JSON.parse(raw);
      if (data.op !== 'publish' || !data.topic) return;
      this._state[data.topic] = data.msg;
      this._freqCounters[data.topic] = (this._freqCounters[data.topic] || 0) + 1;
      this.emit(data.topic, data.msg);
    } catch {
      /* ignore malformed rosbridge messages */
    }
  }

  publishCmdVel(linear, angular) {
    const msg = {
      linear: { x: linear, y: 0, z: 0 },
      angular: { x: 0, y: 0, z: angular },
    };
    this._state[SIM_TOPICS.CMD_VEL] = msg;
    this._freqCounters[SIM_TOPICS.CMD_VEL]++;
    this.emit(SIM_TOPICS.CMD_VEL, msg);
    this._send({
      op: 'publish',
      topic: SIM_TOPICS.CMD_VEL,
      msg,
    });
  }

  subscribe(topic, callback) {
    this._subscribe(topic);
    return this.on(topic, callback);
  }

  getLatest(topic) {
    return this._state[topic];
  }

  getFrequencies() {
    return { ...this._freqHz };
  }

  reset() {
    this.publishCmdVel(0, 0);
  }

  destroy() {
    clearInterval(this._freqTimer);
    this.ws?.close();
    this._listeners.clear();
    this._subscribed.clear();
  }
}

export const realRos = new RealRosService();
export default realRos;
