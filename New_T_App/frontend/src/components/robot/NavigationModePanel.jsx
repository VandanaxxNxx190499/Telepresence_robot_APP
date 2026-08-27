import { motion } from 'framer-motion';
import {
  AUTO_FEATURES,
  NAVIGATION_MODES,
  NAV_MODE_LABELS,
} from '../../utils/constants.js';

const MODES = [
  {
    id: NAVIGATION_MODES.MANUAL,
    icon: '🎮',
    desc: 'Keyboard & direction pad. Front ultrasonic safety always active.',
  },
  {
    id: NAVIGATION_MODES.PERSON_FOLLOW,
    icon: '🚶',
    desc: 'YOLOv8 person follow. Ultrasonic safety overrides all auto commands.',
  },
];

export function NavigationModePanel({
  mode,
  onModeChange,
  rosConnected,
  visionRunning,
  navReason,
}) {
  return (
    <div className="space-y-3">
      <p className="text-center font-mono text-[10px] uppercase tracking-widest text-lime-400/70">
        Navigation Mode
      </p>

      <div className="rounded-lg border border-cyan-500/25 bg-cyan-950/20 px-3 py-2 text-[11px] text-cyan-100/90">
        <strong>Ultrasonic safety:</strong> always on in every mode — blocks forward and auto-stops near obstacles.
      </div>

      <div className="space-y-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onModeChange(m.id)}
            className={`w-full rounded-lg border px-3 py-2 text-left transition ${
              mode === m.id
                ? 'border-lime-400/50 bg-lime-900/40 shadow'
                : 'border-lime-400/10 bg-black/20 hover:bg-lime-900/20'
            }`}
          >
            <div className="flex items-center gap-2">
              <span>{m.icon}</span>
              <span className="text-xs font-bold text-lime-200">
                {NAV_MODE_LABELS[m.id]}
              </span>
              {mode === m.id && (
                <span className="ml-auto rounded bg-lime-600 px-1.5 py-0.5 text-[9px] text-white">
                  ACTIVE
                </span>
              )}
            </div>
            <p className="mt-1 pl-6 text-[10px] text-lime-200/60">{m.desc}</p>
          </button>
        ))}
      </div>

      {mode !== NAVIGATION_MODES.MANUAL && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border border-amber-400/30 bg-amber-900/20 px-3 py-2 text-[11px] text-amber-100"
        >
          <strong>Auto command:</strong>{' '}
          {navReason || (visionRunning ? 'Analyzing…' : 'Start vision service')}
          {!rosConnected && (
            <p className="mt-1 text-amber-200/60">ROS offline — local vision still works</p>
          )}
        </motion.div>
      )}

      <div className="rounded-lg border border-slate-600/40 bg-black/20 px-3 py-2">
        <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-slate-500">
          Pipeline
        </p>
        <ul className="space-y-1">
          {AUTO_FEATURES.map((f) => (
            <li key={f.id} className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300">{f.label}</span>
              <span className={f.status === 'active' ? 'text-emerald-400' : 'text-amber-400/80'}>
                {f.status === 'active' ? '● active' : '○ planned'}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
