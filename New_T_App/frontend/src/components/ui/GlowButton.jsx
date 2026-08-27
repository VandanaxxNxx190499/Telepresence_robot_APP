import { motion } from 'framer-motion';

const variants = {
  default: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 hover:shadow-glow',
  danger: 'border-red-500/50 bg-red-500/15 text-red-300 hover:bg-red-500/25 hover:shadow-glow-red',
  success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:shadow-glow-green',
  ghost: 'border-slate-600/50 bg-slate-800/40 text-slate-300 hover:bg-slate-700/50',
  disabled: 'border-slate-700/40 bg-slate-800/20 text-slate-600 cursor-not-allowed opacity-50',
};

export function GlowButton({
  children,
  variant = 'default',
  disabled = false,
  active = false,
  className = '',
  ...props
}) {
  const v = disabled ? 'disabled' : variant;
  return (
    <motion.button
      whileTap={disabled ? {} : { scale: 0.96 }}
      whileHover={disabled ? {} : { scale: 1.02 }}
      disabled={disabled}
      className={`rounded-lg border px-4 py-2 font-display text-sm font-semibold tracking-wide transition-all ${variants[v]} ${active ? 'shadow-glow ring-1 ring-cyan-400/50' : ''} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
