import { motion } from 'framer-motion';
import { GlowButton } from '../ui/GlowButton.jsx';

export function ControlPad({
  onForward,
  onBackward,
  onLeft,
  onRight,
  onStop,
  disabled,
  activeState,
}) {
  const btn = (dir, label, handler) => (
    <GlowButton
      variant={activeState === dir ? 'success' : 'default'}
      disabled={disabled}
      active={activeState === dir}
      className="min-w-[72px]"
      onMouseDown={handler}
      onMouseUp={onStop}
      onMouseLeave={onStop}
      onTouchStart={(e) => {
        e.preventDefault();
        handler();
      }}
      onTouchEnd={(e) => {
        e.preventDefault();
        onStop();
      }}
    >
      {label}
    </GlowButton>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="grid grid-cols-3 gap-2 justify-items-center"
    >
      <div />
      {btn('FORWARD', '▲ FWD', onForward)}
      <div />
      {btn('LEFT', '◀ L', onLeft)}
      <GlowButton variant="ghost" onClick={onStop} disabled={disabled}>
        ■ STOP
      </GlowButton>
      {btn('RIGHT', 'R ▶', onRight)}
      <div />
      {btn('BACKWARD', '▼ BACK', onBackward)}
      <div />
    </motion.div>
  );
}
