import { motion } from 'framer-motion';

export function SpeedSlider({ value, onChange, disabled }) {
  return (
    <div className={`space-y-2 ${disabled ? 'opacity-40 pointer-events-none' : ''}`}>
      <div className="flex justify-between font-mono text-xs text-slate-400">
        <span>Motor speed</span>
        <motion.span key={value} className="text-cyan-400">
          {value}
        </motion.span>
      </div>
      <input
        type="range"
        min={200}
        max={1023}
        step={50}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-cyan-400"
      />
    </div>
  );
}
