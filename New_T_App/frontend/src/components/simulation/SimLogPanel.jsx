/**
 * SimLogPanel.jsx
 * ----------------
 * Scrollable simulation event log.
 * Color-coded by level: INFO (cyan) / WARN (amber) / ERROR (red).
 * Auto-scrolls to the latest entry. Supports clearing.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion }                                    from 'framer-motion';
import { useSim }                                    from '../../context/SimContext.jsx';

// ── Log entry row ─────────────────────────────────────────────────────────────

const LEVEL_STYLE = {
  info:  { tag: 'INFO',  bg: 'bg-cyan-900/10',    border: 'border-cyan-500/10',  text: 'text-cyan-300',  tagCls: 'bg-cyan-900/30 text-cyan-400 border-cyan-500/30' },
  warn:  { tag: 'WARN',  bg: 'bg-amber-900/10',   border: 'border-amber-500/10', text: 'text-amber-300', tagCls: 'bg-amber-900/30 text-amber-400 border-amber-500/30' },
  error: { tag: 'ERROR', bg: 'bg-red-900/10',     border: 'border-red-500/10',   text: 'text-red-300',   tagCls: 'bg-red-900/30 text-red-400 border-red-500/40' },
};

function formatTs(ts) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}.${String(d.getMilliseconds()).padStart(3,'0').slice(0,2)}`;
}

function LogEntry({ entry }) {
  const cfg = LEVEL_STYLE[entry.level] ?? LEVEL_STYLE.info;
  return (
    <div className={`flex items-start gap-2 rounded px-2 py-1 ${cfg.bg} border ${cfg.border}`}>
      <span className="mt-0.5 shrink-0 font-mono text-xs text-slate-600">{formatTs(entry.ts)}</span>
      <span className={`mt-0.5 shrink-0 rounded border px-1 py-0.5 font-mono text-xs font-bold ${cfg.tagCls}`}>{cfg.tag}</span>
      <span className={`font-mono text-xs leading-relaxed ${cfg.text}`}>{entry.msg}</span>
    </div>
  );
}

// ── Component ──────────────────────────────────────────────────────────────────

export function SimLogPanel() {
  const { logs, addLog } = useSim();
  const scrollRef  = useRef(null);
  const [paused, setPaused]   = useState(false);
  const [filter, setFilter]   = useState('all'); // 'all' | 'info' | 'warn' | 'error'

  // Auto-scroll
  useEffect(() => {
    if (!paused && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, paused]);

  const handleClear = useCallback(() => {
    addLog('info', 'Log cleared by user');
  }, [addLog]);

  const filtered = filter === 'all' ? logs : logs.filter((l) => l.level === filter);

  const counts = {
    info:  logs.filter((l) => l.level === 'info').length,
    warn:  logs.filter((l) => l.level === 'warn').length,
    error: logs.filter((l) => l.level === 'error').length,
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.15 }}
      className="tele-panel flex flex-col p-4"
      style={{ minHeight: 260 }}
    >
      {/* Header */}
      <div className="mb-3 flex items-center justify-between border-b border-lime-500/20 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">📋</span>
          <h2 className="text-sm font-bold tracking-widest text-lime-300 uppercase">Sim Log</h2>
          <span className="rounded-full bg-slate-800/60 px-2 py-0.5 font-mono text-xs text-slate-400">
            {logs.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Filter buttons */}
          {(['all', 'info', 'warn', 'error']).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded px-2 py-0.5 font-mono text-xs transition-all ${
                filter === f
                  ? f === 'all'   ? 'bg-slate-700/60 text-slate-200' :
                    f === 'info'  ? 'bg-cyan-900/40 text-cyan-300' :
                    f === 'warn'  ? 'bg-amber-900/40 text-amber-300' :
                                    'bg-red-900/40 text-red-300'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {f === 'all' ? 'All' : `${f.toUpperCase()} ${counts[f]}`}
            </button>
          ))}

          {/* Pause / Resume auto-scroll */}
          <button
            onClick={() => setPaused((p) => !p)}
            className={`rounded border px-2 py-0.5 font-mono text-xs transition-all ${
              paused
                ? 'border-amber-500/40 text-amber-400'
                : 'border-slate-600/40 text-slate-500 hover:text-slate-300'
            }`}
          >
            {paused ? '▶ Resume' : '⏸ Pause'}
          </button>

          {/* Clear */}
          <button
            onClick={handleClear}
            className="rounded border border-slate-700/40 px-2 py-0.5 font-mono text-xs text-slate-500 transition-all hover:text-slate-300"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Log scroll area */}
      <div
        ref={scrollRef}
        className="flex flex-col gap-0.5 overflow-y-auto pr-1"
        style={{ maxHeight: 220, minHeight: 120 }}
      >
        {filtered.length === 0 ? (
          <div className="py-8 text-center font-mono text-xs text-slate-600">No entries</div>
        ) : (
          filtered.map((entry) => <LogEntry key={entry.id} entry={entry} />)
        )}
      </div>

      {/* Footer */}
      <div className="mt-2 border-t border-lime-500/10 pt-2 text-right font-mono text-xs text-slate-600">
        {paused ? '⏸ Scroll paused' : '▼ Auto-scrolling'}
      </div>
    </motion.div>
  );
}
