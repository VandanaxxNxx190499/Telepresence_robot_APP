import { AnimatePresence, motion } from 'framer-motion';

export function ObstacleBanner({ obstacle, state, distance }) {
  const autoStopped =
    obstacle || state === 'STOPPED' || (distance != null && distance < 15);

  return (
    <AnimatePresence>
      {obstacle && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className="rounded-lg border border-red-500/50 bg-red-500/15 px-4 py-3 text-center font-display text-sm font-semibold tracking-wide text-red-300 shadow-glow-red"
        >
          OBSTACLE DETECTED — {distance != null ? `${distance} cm` : 'proximity alert'}
        </motion.div>
      )}
      {!obstacle && autoStopped && distance != null && distance < 25 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-center font-mono text-xs text-amber-300"
        >
          Proximity caution — auto-stop may engage
        </motion.div>
      )}
    </AnimatePresence>
  );
}
