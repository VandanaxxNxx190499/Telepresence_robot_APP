/**
 * SlamPanel.jsx
 * --------------
 * SLAM / map visualization panel.
 * Renders an occupancy-grid placeholder, robot pose, navigation goal input,
 * and SLAM status indicators.
 */

import { useEffect, useRef, useState } from 'react';
import { motion }                       from 'framer-motion';
import { useSim }                       from '../../context/SimContext.jsx';
import { fmtPos, fmtDeg }              from '../../services/simulation/simTelemetry.js';

// ── Occupancy grid mini-map ────────────────────────────────────────────────────

function OccupancyGrid({ robotX, robotY, theta }) {
  const canvasRef = useRef(null);
  const cellsRef  = useRef(null);

  // Initialise a random-ish occupancy grid (walls + open space)
  useEffect(() => {
    const COLS = 30;
    const ROWS = 20;
    const grid = Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, (_, c) => {
        if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) return 1; // wall
        if ((r % 7 === 3 && c > 4 && c < 20) || (c % 9 === 5 && r > 3 && r < 16)) return 1;
        return Math.random() < 0.04 ? 0.5 : 0; // free + small obstacles
      })
    );
    cellsRef.current = grid;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !cellsRef.current) return;

    const ctx  = canvas.getContext('2d');
    const W    = canvas.width;
    const H    = canvas.height;
    const grid = cellsRef.current;
    const ROWS = grid.length;
    const COLS = grid[0].length;
    const cw   = W / COLS;
    const ch   = H / ROWS;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a1a0a';
    ctx.fillRect(0, 0, W, H);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const v = grid[r][c];
        if (v === 1)   ctx.fillStyle = '#4e9f3d88';
        else if (v === 0.5) ctx.fillStyle = '#33331188';
        else ctx.fillStyle = '#1a2a1a';
        ctx.fillRect(c * cw, r * ch, cw - 0.5, ch - 0.5);
      }
    }

    // Draw robot
    const rx = (robotX / 5) * (W / 2) + W / 2;
    const ry = H / 2 - (robotY / 5) * (H / 2);
    ctx.save();
    ctx.translate(Math.max(8, Math.min(W - 8, rx)), Math.max(8, Math.min(H - 8, ry)));
    ctx.rotate(-theta);

    // Robot body
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-6, -4, 12, 8);

    // Direction arrow
    ctx.fillStyle = '#ff4444';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(4, -3);
    ctx.lineTo(4, 3);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }, [robotX, robotY, theta]);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={140}
      className="w-full rounded-lg border border-lime-500/20"
    />
  );
}

// ── Component ──────────────────────────────────────────────────────────────────

export function SlamPanel() {
  const { simRobot } = useSim();
  const { telemetry } = simRobot;
  const [navGoal, setNavGoal] = useState({ x: '', y: '' });
  const [goalSet, setGoalSet] = useState(false);

  const handleSetGoal = () => {
    if (navGoal.x !== '' && navGoal.y !== '') {
      setGoalSet(true);
    }
  };

  const handleClearGoal = () => {
    setGoalSet(false);
    setNavGoal({ x: '', y: '' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="tele-panel flex flex-col gap-3 p-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-lime-500/20 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">🗺️</span>
          <h2 className="text-sm font-bold tracking-widest text-lime-300 uppercase">SLAM / Map</h2>
        </div>
        <div className="flex gap-1.5">
          <span className="rounded-full border border-lime-500/30 bg-lime-900/30 px-2 py-0.5 font-mono text-xs text-lime-300">
            Building
          </span>
        </div>
      </div>

      {/* Occupancy grid */}
      <div>
        <p className="mb-1.5 text-xs text-slate-500 font-semibold uppercase tracking-widest">Occupancy Grid</p>
        <OccupancyGrid robotX={telemetry.x} robotY={telemetry.y} theta={telemetry.theta} />
        <div className="mt-1 flex justify-between font-mono text-xs text-slate-600">
          <span>30×20 cells · 0.05 m/px</span>
          <span className="text-lime-600">Map: 1.5 m × 1.0 m</span>
        </div>
      </div>

      {/* Robot pose */}
      <div className="rounded-lg border border-lime-500/10 bg-black/30 p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-lime-500/70">Robot Pose</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'X',       value: fmtPos(telemetry.x),     color: 'text-red-400' },
            { label: 'Y',       value: fmtPos(telemetry.y),     color: 'text-green-400' },
            { label: 'Heading', value: fmtDeg(telemetry.theta), color: 'text-cyan-400' },
          ].map(({ label, value, color }) => (
            <div key={label} className="text-center">
              <div className={`font-mono text-sm font-bold ${color}`}>{value}</div>
              <div className="text-xs text-slate-600">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Navigation goal */}
      <div className="rounded-lg border border-lime-500/10 bg-black/20 p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-lime-500/70">Navigation Goal</p>
        <div className="flex gap-2 mb-2">
          <input
            type="number"
            placeholder="x (m)"
            value={navGoal.x}
            onChange={(e) => setNavGoal((g) => ({ ...g, x: e.target.value }))}
            className="flex-1 rounded border border-lime-500/20 bg-black/40 px-2 py-1.5 font-mono text-xs text-lime-200 placeholder-slate-600 focus:outline-none focus:border-lime-400/50"
          />
          <input
            type="number"
            placeholder="y (m)"
            value={navGoal.y}
            onChange={(e) => setNavGoal((g) => ({ ...g, y: e.target.value }))}
            className="flex-1 rounded border border-lime-500/20 bg-black/40 px-2 py-1.5 font-mono text-xs text-lime-200 placeholder-slate-600 focus:outline-none focus:border-lime-400/50"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleSetGoal}
            className="flex-1 rounded border border-lime-500/40 bg-lime-900/30 py-1.5 text-xs font-semibold text-lime-300 transition-all hover:bg-lime-500/20"
          >
            Send Goal
          </button>
          {goalSet && (
            <button
              onClick={handleClearGoal}
              className="rounded border border-slate-600/40 bg-slate-800/30 px-3 py-1.5 text-xs font-semibold text-slate-400 transition-all hover:bg-slate-700/30"
            >
              Clear
            </button>
          )}
        </div>
        {goalSet && (
          <div className="mt-2 rounded border border-amber-500/30 bg-amber-900/20 px-2 py-1 font-mono text-xs text-amber-300">
            Goal: ({navGoal.x}, {navGoal.y}) — Nav2 planning...
          </div>
        )}
      </div>

      {/* Status */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: 'Map Status',  value: 'Building',  color: 'text-amber-400' },
          { label: 'SLAM Status', value: 'Running',   color: 'text-lime-400' },
          { label: 'Loop Closures', value: '0',       color: 'text-slate-400' },
          { label: 'Keyframes',   value: '—',         color: 'text-slate-400' },
        ].map(({ label, value, color }) => (
          <div key={label} className="rounded-lg border border-slate-700/40 bg-black/20 p-2">
            <div className={`font-mono text-sm font-bold ${color}`}>{value}</div>
            <div className="text-xs text-slate-600">{label}</div>
          </div>
        ))}
      </div>

      <p className="text-center font-mono text-xs text-slate-600">
        SLAM Toolbox · ORB-SLAM3 interface ready
      </p>
    </motion.div>
  );
}
