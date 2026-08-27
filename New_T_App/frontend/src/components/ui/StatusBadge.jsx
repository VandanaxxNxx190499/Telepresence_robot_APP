export function StatusBadge({ label, status = 'offline', pulse = false }) {
  const colors = {
    online: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
    connecting: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
    offline: 'bg-slate-700/40 text-slate-400 border-slate-600/40',
    error: 'bg-red-500/20 text-red-400 border-red-500/40',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs ${colors[status] || colors.offline}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${status === 'online' ? 'bg-emerald-400' : status === 'connecting' ? 'bg-amber-400' : 'bg-slate-500'} ${pulse ? 'animate-pulse' : ''}`}
      />
      {label}
    </span>
  );
}
