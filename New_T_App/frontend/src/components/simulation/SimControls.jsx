/**
 * SimControls.jsx
 * ----------------
 * Left panel of the Simulation tab.
 * Contains sim lifecycle controls, manual teleop direction pad,
 * speed slider, and keyboard hints.
 * Only affects the simulated robot — never touches ESP8266.
 */

import { useState }      from 'react';
import { motion }        from 'framer-motion';
import { useSim }        from '../../context/SimContext.jsx';
import { useSimKeyboard } from '../../hooks/useSimKeyboard.js';

const PAD_BTN =
  'flex items-center justify-center rounded-xl border border-lime-500/30 bg-lime-900/30 text-white text-lg font-bold transition-all select-none cursor-pointer hover:bg-lime-700/40 active:scale-90 active:bg-lime-500/50';

function DirButton({ label, onPress, onRelease, style = {} }) {
  return (
    <div
      className={PAD_BTN}
      style={{ width: 52, height: 52, ...style }}
      onPointerDown={onPress}
      onPointerUp={onRelease}
      onPointerLeave={onRelease}
    >
      {label}
    </div>
  );
}

const SPEED_OPTIONS = [
  { label: '0.5×', value: 0.5 },
  { label: '1×',   value: 1.0 },
  { label: '2×',   value: 2.0 },
  { label: '5×',   value: 5.0 },
];

export function SimControls() {
  const { simRobot, addLog } = useSim();
  const { running, speed, setSpeed, sendCmd, emergencyStop, resetPose, pauseSim, resumeSim } = simRobot;

  // Active key pressed from buttons
  const [activeDir, setActiveDir] = useState(null);

  // Keyboard teleop (active only on simulation page)
  useSimKeyboard({ enabled: true, onCmd: sendCmd });

  // Button handlers
  const press = (dir) => {
    setActiveDir(dir);
    const map = {
      forward:  [0.4, 0],
      backward: [-0.4, 0],
      left:     [0, 1.0],
      right:    [0, -1.0],
    };
    const [lin, ang] = map[dir];
    sendCmd(lin * speed, ang * speed);
  };

  const release = () => {
    setActiveDir(null);
    sendCmd(0, 0);
  };

  const handleReset = () => {
    resetPose();
    addLog('info', 'Robot pose reset to origin (0, 0, 0)');
  };

  const handlePauseResume = () => {
    if (running) { pauseSim(); addLog('warn', 'Simulation PAUSED'); }
    else         { resumeSim(); addLog('info', 'Simulation RESUMED'); }
  };

  const handleEmergencyStop = () => {
    emergencyStop();
    addLog('warn', 'EMERGENCY STOP activated');
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="tele-panel flex flex-col gap-4 p-4"
    >
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-lime-500/20 pb-3">
        <span className="text-lg">🕹️</span>
        <h2 className="text-sm font-bold tracking-widest text-lime-300 uppercase">Sim Controls</h2>
      </div>

      {/* Lifecycle buttons */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={handlePauseResume}
          className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-all ${
            running
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
              : 'border-lime-500/40 bg-lime-500/15 text-lime-300 hover:bg-lime-500/25'
          }`}
        >
          {running ? '⏸ Pause' : '▶ Resume'}
        </button>
        <button
          onClick={handleReset}
          className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2 py-2 text-xs font-semibold text-cyan-300 transition-all hover:bg-cyan-500/20"
        >
          ↺ Reset
        </button>
        <button
          onClick={handleEmergencyStop}
          className="rounded-lg border border-red-500/50 bg-red-500/15 px-2 py-2 text-xs font-semibold text-red-300 transition-all hover:bg-red-500/30"
        >
          🛑 Stop
        </button>
      </div>

      {/* Speed multiplier */}
      <div>
        <p className="mb-2 text-xs font-semibold text-lime-400/80 uppercase tracking-widest">Speed</p>
        <div className="grid grid-cols-4 gap-1">
          {SPEED_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSpeed(opt.value)}
              className={`rounded-lg border py-1.5 text-xs font-bold transition-all ${
                speed === opt.value
                  ? 'border-lime-400/60 bg-lime-500/30 text-lime-200'
                  : 'border-lime-500/20 bg-lime-900/20 text-lime-500 hover:bg-lime-500/15'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Direction pad */}
      <div>
        <p className="mb-2 text-xs font-semibold text-lime-400/80 uppercase tracking-widest">Teleop</p>
        <div className="flex flex-col items-center gap-1.5">
          {/* Forward */}
          <DirButton
            label="▲"
            onPress={() => press('forward')}
            onRelease={release}
            style={{ background: activeDir === 'forward' ? 'rgba(78,159,61,0.5)' : undefined }}
          />
          {/* Middle row */}
          <div className="flex gap-1.5">
            <DirButton
              label="◄"
              onPress={() => press('left')}
              onRelease={release}
              style={{ background: activeDir === 'left' ? 'rgba(78,159,61,0.5)' : undefined }}
            />
            {/* Stop centre */}
            <div
              className={PAD_BTN + ' cursor-default opacity-40'}
              style={{ width: 52, height: 52 }}
            >
              ●
            </div>
            <DirButton
              label="►"
              onPress={() => press('right')}
              onRelease={release}
              style={{ background: activeDir === 'right' ? 'rgba(78,159,61,0.5)' : undefined }}
            />
          </div>
          {/* Backward */}
          <DirButton
            label="▼"
            onPress={() => press('backward')}
            onRelease={release}
            style={{ background: activeDir === 'backward' ? 'rgba(78,159,61,0.5)' : undefined }}
          />
        </div>
      </div>

      {/* Emergency stop full-width */}
      <button
        onClick={handleEmergencyStop}
        className="mt-1 w-full rounded-xl border-2 border-red-500/60 bg-red-900/30 py-3 font-bold text-red-300 tracking-widest uppercase text-sm transition-all hover:bg-red-700/40 hover:border-red-400/80 active:scale-95"
      >
        🛑 Emergency Stop
      </button>

      {/* Keyboard hints */}
      <div className="rounded-lg border border-lime-500/10 bg-black/30 p-3">
        <p className="mb-2 text-xs font-semibold text-lime-500/70 uppercase tracking-widest">Keyboard</p>
        <div className="grid grid-cols-2 gap-1 font-mono text-xs text-slate-400">
          <span>W / ↑</span><span className="text-lime-400">Forward</span>
          <span>S / ↓</span><span className="text-lime-400">Backward</span>
          <span>A / ←</span><span className="text-lime-400">Turn Left</span>
          <span>D / →</span><span className="text-lime-400">Turn Right</span>
          <span>Space</span><span className="text-red-400">Stop</span>
        </div>
      </div>
    </motion.div>
  );
}
