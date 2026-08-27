import { motion } from 'framer-motion';

export function AutonomousToggle({ isAutoMode, onEnable, onDisable, busy }) {
  return (
    <div className="space-y-2">
      {isAutoMode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border border-purple-400/40 bg-purple-900/30 px-2 py-1.5 text-center text-xs font-bold text-purple-200"
        >
          ◈ AUTO MODE
        </motion.div>
      )}
      <div className="flex gap-1">
        <button
          type="button"
          className="tele-btn flex-1 text-xs"
          disabled={busy || isAutoMode}
          onClick={onEnable}
        >
          Auto ON
        </button>
        <button
          type="button"
          className="tele-btn flex-1 text-xs opacity-80"
          disabled={busy || !isAutoMode}
          onClick={onDisable}
        >
          Auto OFF
        </button>
      </div>
    </div>
  );
}
