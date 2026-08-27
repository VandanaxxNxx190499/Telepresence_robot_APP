/**
 * MobileVisionPanel.jsx
 * ----------------------
 * Receives the phone viewer camera in simulation and drives mock ROS /cmd_vel
 * from person-follow or gesture commands.
 */

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useWebRTC } from '../../hooks/useWebRTC.js';
import { useVisionPipeline } from '../../hooks/useVisionPipeline.js';
import { useSim } from '../../context/SimContext.jsx';
import { ROLES } from '../../utils/roles.js';
import { NAVIGATION_MODES } from '../../utils/constants.js';
import { mockRos, SIM_TOPICS } from '../../services/simulation/mockRosService.js';
import { VisionOverlay } from '../vision/VisionOverlay.jsx';
import { StatusBadge } from '../ui/StatusBadge.jsx';

const SIM_CAMERA_ROOM = 'sim-vision';

const ACTION_LABELS = {
  forward: 'Forward',
  backward: 'Backward',
  left: 'Turn left',
  right: 'Turn right',
  stop: 'Stop',
};

function actionToVelocity(action) {
  const map = {
    forward: [0.32, 0],
    backward: [-0.24, 0],
    left: [0, 0.85],
    right: [0, -0.85],
    stop: [0, 0],
  };
  return map[action] || map.stop;
}

function MobileVideo({ stream }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (!videoRef.current) return;
    videoRef.current.srcObject = stream || null;
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className="h-full w-full rounded-lg object-cover"
    />
  );
}

export function MobileVisionPanel() {
  const { simRobot, addLog } = useSim();
  const [mode, setMode] = useState('person');
  const [active, setActive] = useState(false);
  const lastActionRef = useRef('stop');

  const webrtc = useWebRTC({
    roomId: SIM_CAMERA_ROOM,
    role: ROLES.OPERATOR,
    localMedia: false,
  });

  const vision = useVisionPipeline({
    videoStream: webrtc.remoteStream,
    enabled: active && Boolean(webrtc.remoteStream),
    navigationMode: NAVIGATION_MODES.PERSON_FOLLOW,
    ultrasonic: null,
  });

  useEffect(() => {
    webrtc.startSession();
    return () => webrtc.stopSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const personAction = vision.vision?.navigation?.action || 'stop';
  const gestureAction = vision.vision?.gesture?.command || 'stop';
  const selectedAction = mode === 'gesture' ? gestureAction : personAction;
  const selectedReason =
    mode === 'gesture'
      ? vision.vision?.gesture?.reason || 'waiting_for_hand'
      : vision.vision?.navigation?.reason || 'waiting_for_person';

  useEffect(() => {
    if (!active) {
      simRobot.sendCmd(0, 0);
      lastActionRef.current = 'stop';
      return;
    }

    const [linear, angular] = actionToVelocity(selectedAction);
    simRobot.sendCmd(linear, angular);
    mockRos.publish(SIM_TOPICS.MOBILE_VISION, {
      mode,
      active,
      frames: vision.framesAnalyzed,
      person: vision.vision?.target_person || null,
      gesture: vision.vision?.gesture || null,
      action: selectedAction,
      reason: selectedReason,
    });
    mockRos.publish(
      mode === 'gesture' ? SIM_TOPICS.GESTURE_COMMAND : SIM_TOPICS.PERSON_FOLLOW,
      { action: selectedAction, linear, angular, reason: selectedReason }
    );

    if (selectedAction !== lastActionRef.current) {
      addLog(
        'info',
        `Mobile camera ${mode} command -> ${selectedAction.toUpperCase()} (${selectedReason})`
      );
      lastActionRef.current = selectedAction;
    }
  }, [active, selectedAction, selectedReason, mode, simRobot, addLog, vision.framesAnalyzed, vision.vision]);

  const phoneUrl = `/#/viewer?room=${SIM_CAMERA_ROOM}`;
  const connected = Boolean(webrtc.remoteStream);
  const gesture = vision.vision?.gesture;
  const targetPerson = vision.vision?.target_person;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.12 }}
      className="tele-panel p-4"
    >
      <div className="mb-3 flex flex-col gap-3 border-b border-lime-500/20 pb-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">📱</span>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-lime-300">
              Mobile Camera AI Control
            </h2>
            <p className="font-mono text-xs text-slate-500">Room: {SIM_CAMERA_ROOM}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            label={connected ? 'Phone camera connected' : 'Waiting for phone'}
            status={connected ? 'online' : 'connecting'}
            pulse={!connected}
          />
          <StatusBadge
            label={vision.visionOnline ? 'Vision online' : 'Vision offline'}
            status={vision.visionOnline ? 'online' : 'offline'}
          />
          <button
            type="button"
            onClick={() => setActive((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-all ${
              active
                ? 'border-red-500/40 bg-red-900/30 text-red-300'
                : 'border-lime-500/40 bg-lime-900/30 text-lime-300 hover:bg-lime-500/20'
            }`}
          >
            {active ? 'Stop AI Drive' : 'Start AI Drive'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(260px,420px)_1fr]">
        <div className="relative aspect-video overflow-hidden rounded-lg border border-cyan-500/20 bg-black">
          <MobileVideo stream={webrtc.remoteStream} />
          {!webrtc.remoteStream && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 px-4 text-center">
              <p className="text-sm font-semibold text-lime-300">Open mobile viewer camera</p>
              <code className="mt-2 rounded border border-lime-500/20 bg-black/40 px-2 py-1 text-xs text-amber-200">
                {phoneUrl}
              </code>
            </div>
          )}
          {active && <VisionOverlay vision={vision.vision} headPose={vision.vision?.head_pose} />}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-lime-500/15 bg-black/25 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-lime-400/80">
              Control Mode
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['person', 'Person follow'],
                ['gesture', 'Gesture command'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold transition-all ${
                    mode === id
                      ? 'border-lime-400/60 bg-lime-500/25 text-lime-100'
                      : 'border-slate-600/40 bg-slate-900/40 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-3 rounded border border-cyan-500/20 bg-cyan-950/20 p-2">
              <div className="text-xs text-cyan-200/60">Active command</div>
              <div className="text-lg font-bold text-cyan-200">
                {ACTION_LABELS[selectedAction] || selectedAction}
              </div>
              <div className="mt-1 font-mono text-xs text-slate-500">{selectedReason}</div>
            </div>
          </div>

          <div className="rounded-lg border border-amber-500/15 bg-black/25 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-amber-300/80">
              Detection
            </p>
            <div className="space-y-2 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Frames</span>
                <span className="text-lime-300">{vision.framesAnalyzed}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Person</span>
                <span className={targetPerson ? 'text-emerald-300' : 'text-slate-500'}>
                  {targetPerson ? `${Math.round(targetPerson.confidence * 100)}%` : 'none'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gesture</span>
                <span className={gesture?.detected ? 'text-emerald-300' : 'text-slate-500'}>
                  {gesture?.detected ? gesture.name : 'none'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">WebRTC</span>
                <span className="text-cyan-300">{webrtc.rtcStatus}</span>
              </div>
            </div>
            {vision.error && (
              <p className="mt-2 rounded border border-red-500/30 bg-red-900/20 px-2 py-1 text-xs text-red-200">
                {vision.error}
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
