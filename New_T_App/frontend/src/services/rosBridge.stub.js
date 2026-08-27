/**
 * Placeholder for future ROS / rosbridge integration.
 * Swap robotApi calls with topic publish/subscribe when bridge is ready.
 *
 * Planned topics (example):
 *   /cmd_vel          geometry_msgs/Twist
 *   /ultrasonic       sensor_msgs/Range
 *   /robot_mode       std_msgs/String
 *   /camera/compressed sensor_msgs/CompressedImage
 */

export const ROS_BRIDGE_URL = import.meta.env.VITE_ROS_BRIDGE_URL || 'ws://localhost:9090';

export const rosBridge = {
  connect: async () => {
    console.info('[rosBridge] stub — not connected', ROS_BRIDGE_URL);
    return false;
  },
  publishCmdVel: (_linear, _angular) => {},
  subscribeTelemetry: (_callback) => () => {},
};

export default rosBridge;
