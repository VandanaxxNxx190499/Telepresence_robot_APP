/**
 * Selects mock browser ROS or real rosbridge-backed ROS for simulation.
 *
 * Set VITE_SIM_ROS_MODE=real to connect to rosbridge_server.
 */

import { mockRos, SIM_TOPICS } from './mockRosService.js';
import { realRos, ROS_BRIDGE_URL } from './realRosService.js';

export { SIM_TOPICS };

export const SIM_ROS_MODE = import.meta.env.VITE_SIM_ROS_MODE || 'mock';
export const isRealRosMode = SIM_ROS_MODE === 'real';
export const simRos = isRealRosMode ? realRos : mockRos;
export const simRosBridgeUrl = ROS_BRIDGE_URL;

export default simRos;
