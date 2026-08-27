import { motion } from 'framer-motion';

export function UltrasonicDisplay({ distance, obstacle, label = 'Ultrasonic' }) {
  const safe = distance == null ? true : distance > 30 && !obstacle;
  const pct = distance != null ? Math.min(100, (distance / 200) * 100) : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between">
        <span className="font-mono text-xs uppercase tracking-widest text-slate-500">
          {label}
        </span>
        <motion.span
          key={distance}
          initial={{ scale: 1.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`font-display text-3xl font-bold ${safe ? 'text-cyan-400' : 'text-red-400'}`}
        >
          {distance != null ? `${distance}` : '--'}
          <span className="ml-1 text-sm font-normal text-slate-500">cm</span>
        </motion.span>
      </div>

      <div className="relative h-3 overflow-hidden rounded-full bg-slate-800/80">
        <motion.div
          className={`h-full rounded-full ${safe ? 'bg-gradient-to-r from-cyan-600 to-cyan-400' : 'bg-gradient-to-r from-red-700 to-amber-500'}`}
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full opacity-30">
          <div className="h-full w-full animate-scan bg-gradient-to-b from-transparent via-white/20 to-transparent" />
        </div>
      </div>

      <div className="flex justify-between font-mono text-[10px] text-slate-600">
        <span>0</span>
        <span>100</span>
        <span>200 cm</span>
      </div>
    </div>
  );
}
