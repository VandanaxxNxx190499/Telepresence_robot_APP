/**
 * Bottom status grid — mirrors original telepresence_app status-panel.
 */

import { motion, AnimatePresence } from 'framer-motion';

function StatusItem({ label, value, highlight }) {
  return (
    <div className="tele-status-item rounded-lg p-4 text-center">
      <div className="text-sm text-lime-300/90">{label}</div>
      <div className={`mt-1 text-lg font-bold ${highlight || 'text-amber-300'}`}>{value}</div>
    </div>
  );
}

const COMMAND_NAMES = {
  FORWARD: 'Forward',
  BACKWARD: 'Backward',
  LEFT: 'Left',
  RIGHT: 'Right',
  STOPPED: 'Stopped',
};

export function StatusBar({
  status,
  rtcStatus,
  signalingStatus,
  obstacle,
  showRobotFields = true,
}) {
  const command = COMMAND_NAMES[status.state] || status.state || 'Stopped';
  const robotMotion =
    status.state === 'STOPPED'
      ? 'Stopped'
      : obstacle
        ? 'Obstacle Detected'
        : 'Moving';

  return (
    <div className="tele-panel mt-4 p-5">
      <AnimatePresence>
        {obstacle && showRobotFields && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-4 animate-pulse rounded-lg bg-gradient-to-r from-red-600 to-red-700 px-4 py-3 text-center font-bold text-white"
          >
            ⚠️ Obstacle detected! Robot stopped
          </motion.div>
        )}
      </AnimatePresence>

      <h2 className="mb-4 text-center text-lg font-semibold text-lime-300">📊 Status Display</h2>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {showRobotFields && (
          <>
            <StatusItem label="Current Command" value={command} />
            <StatusItem
              label="Distance"
              value={status.distance != null ? `${status.distance} cm` : '-- cm'}
            />
            <StatusItem label="Robot Status" value={robotMotion} />
            <StatusItem label="Mode" value={status.mode || 'MANUAL'} />
          </>
        )}
        <StatusItem
          label="WebRTC"
          value={rtcStatus}
          highlight={rtcStatus === 'connected' ? 'text-emerald-300' : 'text-amber-300'}
        />
        <StatusItem label="Signaling" value={signalingStatus} />
        {showRobotFields && (
          <StatusItem label="Speed" value={status.speed ?? '--'} />
        )}
        {showRobotFields && (
          <StatusItem
            label="Obstacle"
            value={obstacle ? 'YES' : 'Clear'}
            highlight={obstacle ? 'text-red-400' : 'text-emerald-300'}
          />
        )}
      </div>
    </div>
  );
}
