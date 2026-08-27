/**
 * Application constants — robot API, navigation modes, ROS topics.
 */

export const ROBOT_BASE_URL =
  import.meta.env.VITE_ROBOT_API_URL || '/api/robot';

export const VISION_API_URL =
  import.meta.env.VITE_VISION_API_URL || '/api/vision';

export const DEFAULT_ROOM_ID = 'robot-1';

export const TELEMETRY_POLL_MS = 200;
export const KEYBOARD_KEEPALIVE_MS = 100;
export const OBSTACLE_STOP_CM = 15;
export const OBSTACLE_CAUTION_CM = 35;
export const VISION_FRAME_INTERVAL_MS = 400;

export const ROBOT_MOTIONS = ['FORWARD', 'BACKWARD', 'LEFT', 'RIGHT', 'STOPPED'];

/** Navigation modes — ultrasonic safety is always on (ESP + dashboard) */
export const NAVIGATION_MODES = {
  MANUAL: 'MANUAL',
  PERSON_FOLLOW: 'PERSON_FOLLOW',
};

export const NAV_MODE_LABELS = {
  MANUAL: 'Manual Teleoperation',
  PERSON_FOLLOW: 'Automatic Person Following',
};

export const AUTO_FEATURES = [
  { id: 'yolo', label: 'YOLOv8 person detection (pretrained)', status: 'active' },
  { id: 'face', label: 'MediaPipe Face Mesh head tracking', status: 'active' },
  { id: 'obstacle', label: 'Front ultrasonic safety (always on)', status: 'active' },
  { id: 'slam', label: 'ORB-SLAM3 trajectory (visualization)', status: 'active' },
  { id: 'safe_distance', label: 'Safe distance via bbox size', status: 'active' },
  { id: 'gaze', label: 'Gaze-based steering from head yaw', status: 'planned' },
];

export const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export const KEY_BINDINGS = {
  ArrowUp: 'forward',
  ArrowDown: 'backward',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'forward',
  W: 'forward',
  s: 'backward',
  S: 'backward',
  a: 'left',
  A: 'left',
  d: 'right',
  D: 'right',
  ' ': 'stop',
};

/** Legacy alias */
export const NAV_MODES = NAVIGATION_MODES;
