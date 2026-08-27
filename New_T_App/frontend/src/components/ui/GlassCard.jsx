import { motion } from 'framer-motion';

export function GlassCard({ children, className = '', glow = false, ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={`glass-card p-4 ${glow ? 'glow-border shadow-glow' : ''} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
