/**
 * AIModulePanel.jsx
 * ------------------
 * Dedicated AI modules panel for the Simulation tab.
 * Displays 8 module cards with status badges and toggle buttons.
 * States cycle: inactive → running → completed → inactive
 * Error state also supported.
 */

import { motion } from 'framer-motion';
import { useSim } from '../../context/SimContext.jsx';
import { AI_MODULE_DEFS } from '../../hooks/useAIModules.js';

// ── Status configuration ──────────────────────────────────────────────────────

const STATUS_CONFIG = {
  inactive:  { label: 'Inactive',   dot: 'bg-slate-500',   badge: 'border-slate-600/50 bg-slate-800/40 text-slate-400',   btn: 'border-lime-500/40 bg-lime-900/20 text-lime-400 hover:bg-lime-500/20' },
  running:   { label: 'Running',    dot: 'bg-lime-400 animate-pulse', badge: 'border-lime-500/50 bg-lime-900/30 text-lime-300', btn: 'border-amber-500/40 bg-amber-900/20 text-amber-400 hover:bg-amber-500/20' },
  completed: { label: 'Completed',  dot: 'bg-cyan-400',    badge: 'border-cyan-500/50 bg-cyan-900/30 text-cyan-300',       btn: 'border-slate-600/40 bg-slate-800/30 text-slate-400 hover:bg-slate-700/30' },
  error:     { label: 'Error',      dot: 'bg-red-500 animate-pulse', badge: 'border-red-500/50 bg-red-900/30 text-red-300', btn: 'border-red-500/40 bg-red-900/20 text-red-400 hover:bg-red-500/20' },
};

// ── Module card ────────────────────────────────────────────────────────────────

function ModuleCard({ module, status, onToggle, index }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.inactive;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      className="flex flex-col gap-3 rounded-xl border border-lime-500/15 bg-black/30 p-4 backdrop-blur-sm transition-all hover:border-lime-500/30"
      style={{ boxShadow: status === 'running' ? '0 0 16px rgba(78,159,61,0.15)' : undefined }}
    >
      {/* Icon + label */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{module.icon}</span>
          <div>
            <div className="text-sm font-semibold text-slate-200">{module.label}</div>
            <div className="text-xs text-slate-500 mt-0.5">{module.description}</div>
          </div>
        </div>
      </div>

      {/* Status badge */}
      <div className="flex items-center justify-between">
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs ${cfg.badge}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
          {cfg.label}
        </span>

        {/* ROS action topic */}
        <span className="font-mono text-xs text-slate-600 truncate max-w-[120px]" title={module.ros_action}>
          {module.ros_action}
        </span>
      </div>

      {/* Toggle button */}
      <button
        onClick={() => onToggle(module.id)}
        className={`w-full rounded-lg border py-1.5 text-xs font-semibold transition-all ${cfg.btn}`}
      >
        {status === 'inactive'  && '▶ Activate'}
        {status === 'running'   && '⏹ Stop'}
        {status === 'completed' && '↺ Reset'}
        {status === 'error'     && '↺ Retry'}
      </button>
    </motion.div>
  );
}

// ── Component ──────────────────────────────────────────────────────────────────

export function AIModulePanel() {
  const { aiModules } = useSim();
  const { states, toggle, resetAll, runningCount } = aiModules;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="tele-panel p-5"
    >
      {/* Header */}
      <div className="mb-5 flex items-center justify-between border-b border-lime-500/20 pb-4">
        <div className="flex items-center gap-3">
          <span className="text-xl">🤖</span>
          <div>
            <h2 className="text-sm font-bold tracking-widest text-lime-300 uppercase">AI Modules</h2>
            <p className="text-xs text-slate-500 mt-0.5">Click to cycle: Inactive → Running → Completed</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Running count */}
          <div className="flex items-center gap-1.5 rounded-full border border-lime-500/30 bg-lime-900/30 px-3 py-1.5">
            <span className={`h-2 w-2 rounded-full ${runningCount > 0 ? 'bg-lime-400 animate-pulse' : 'bg-slate-600'}`} />
            <span className="font-mono text-xs text-lime-300">{runningCount} running</span>
          </div>
          <button
            onClick={resetAll}
            className="rounded-lg border border-slate-600/40 bg-slate-800/30 px-3 py-1.5 text-xs font-semibold text-slate-400 transition-all hover:bg-slate-700/30"
          >
            Reset All
          </button>
        </div>
      </div>

      {/* Module grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {AI_MODULE_DEFS.map((module, i) => (
          <ModuleCard
            key={module.id}
            module={module}
            status={states[module.id] ?? 'inactive'}
            onToggle={toggle}
            index={i}
          />
        ))}
      </div>

      {/* Future tech tags */}
      <div className="mt-5 border-t border-lime-500/10 pt-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-600">Planned integrations</p>
        <div className="flex flex-wrap gap-1.5">
          {['YOLOv8', 'MediaPipe', 'Whisper STT', 'OpenCV', 'Nav2', 'SLAM Toolbox', 'RealSense D435i', 'LiDAR RPLiDAR A1'].map((t) => (
            <span
              key={t}
              className="rounded border border-slate-700/40 bg-slate-800/20 px-2 py-0.5 font-mono text-xs text-slate-500"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
