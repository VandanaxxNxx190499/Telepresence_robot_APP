import { motion } from 'framer-motion';

function AxisBar({ label, value, barClass, textClass }) {
  const pct = Math.min(100, Math.max(0, ((value + 90) / 180) * 100));
  return (
    <div>
      <div className="mb-1 flex justify-between font-mono text-[10px] text-slate-400">
        <span>{label}</span>
        <span className={textClass}>{value?.toFixed?.(1) ?? '--'}°</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
        <motion.div
          className={`h-full rounded-full ${barClass}`}
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>
    </div>
  );
}

export function FaceOrientationPanel({ headPose, rosConnected }) {
  const pose = headPose;
  const detected = pose?.face_detected;

  return (
    <div className="rounded-lg border border-purple-500/25 bg-purple-950/30 p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-mono text-xs uppercase tracking-widest text-purple-300">
          Face & Head (MediaPipe)
        </h3>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            detected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-400'
          }`}
        >
          {detected ? 'Tracking' : 'No face'}
        </span>
      </div>

      {detected ? (
        <div className="space-y-2">
          <AxisBar label="Yaw (left/right)" value={pose.yaw} barClass="bg-cyan-500" textClass="text-cyan-400" />
          <AxisBar label="Pitch (up/down)" value={pose.pitch} barClass="bg-amber-500" textClass="text-amber-400" />
          <AxisBar label="Roll (tilt)" value={pose.roll} barClass="bg-purple-500" textClass="text-purple-400" />
        </div>
      ) : (
        <p className="text-[11px] text-slate-400">
          Point robot camera at a face. MediaPipe Face Mesh estimates orientation — no training
          required.
        </p>
      )}

      {rosConnected && (
        <p className="mt-2 text-[10px] text-cyan-400/70">Publishing /telepresence/head_pose via ROS</p>
      )}
    </div>
  );
}
