/**
 * useAIModules.js
 * ----------------
 * Manages dummy AI module states for the Simulation tab AI panel.
 * States cycle: inactive → running → completed → inactive
 * Error state can be injected for demonstration.
 *
 * Designed so real AI backends can subscribe to these states later.
 */

import { useCallback, useState } from 'react';

/** @type {Array<{ id: string, label: string, icon: string, description: string }>} */
export const AI_MODULE_DEFS = [
  {
    id:          'person_follow',
    label:       'Person Following',
    icon:        '🚶',
    description: 'Track and follow a detected person using YOLOv8',
    ros_action:  '/telepresence/follow_person',
  },
  {
    id:          'gesture_recognition',
    label:       'Gesture Recognition',
    icon:        '✋',
    description: 'Recognize hand gestures via MediaPipe Hands',
    ros_action:  '/telepresence/gesture_cmd',
  },
  {
    id:          'voice_commands',
    label:       'Voice Commands',
    icon:        '🎤',
    description: 'Transcribe and execute voice commands (Whisper)',
    ros_action:  '/telepresence/voice_cmd',
  },
  {
    id:          'object_detection',
    label:       'Object Detection',
    icon:        '📦',
    description: 'Detect and classify objects in real-time (YOLOv8)',
    ros_action:  '/vision/object_detections',
  },
  {
    id:          'face_detection',
    label:       'Face Detection',
    icon:        '😊',
    description: 'Locate faces and estimate head pose (MediaPipe)',
    ros_action:  '/vision/face_pose',
  },
  {
    id:          'obstacle_avoidance',
    label:       'Obstacle Avoidance',
    icon:        '🛡️',
    description: 'Dynamically avoid obstacles using sensor fusion',
    ros_action:  '/nav/obstacle_layer',
  },
  {
    id:          'autonomous_nav',
    label:       'Autonomous Navigation',
    icon:        '🗺️',
    description: 'Goal-driven navigation via Nav2 + SLAM Toolbox',
    ros_action:  '/navigate_to_pose',
  },
  {
    id:          'path_planning',
    label:       'Path Planning',
    icon:        '📐',
    description: 'Global + local path planning (NavFn + DWB)',
    ros_action:  '/plan_path',
  },
];

/** Cycle order for toggling */
const CYCLE = ['inactive', 'running', 'completed', 'inactive'];

const initialStates = () =>
  Object.fromEntries(AI_MODULE_DEFS.map((m) => [m.id, 'inactive']));

export function useAIModules() {
  const [states, setStates] = useState(initialStates);

  /** Cycle a module through inactive → running → completed → inactive */
  const toggle = useCallback((id) => {
    setStates((prev) => {
      const current = prev[id] ?? 'inactive';
      const idx     = CYCLE.indexOf(current);
      const next    = CYCLE[(idx + 1) % CYCLE.length];
      return { ...prev, [id]: next };
    });
  }, []);

  /** Manually set a specific state */
  const setState = useCallback((id, state) => {
    setStates((prev) => ({ ...prev, [id]: state }));
  }, []);

  /** Set a module to error state */
  const setError = useCallback((id) => {
    setStates((prev) => ({ ...prev, [id]: 'error' }));
  }, []);

  /** Reset all modules to inactive */
  const resetAll = useCallback(() => setStates(initialStates), []);

  /** Count running modules */
  const runningCount = Object.values(states).filter((s) => s === 'running').length;

  return { states, toggle, setState, setError, resetAll, runningCount };
}
