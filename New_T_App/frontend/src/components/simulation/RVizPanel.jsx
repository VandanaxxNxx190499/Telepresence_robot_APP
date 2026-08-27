/**
 * RVizPanel.jsx
 * --------------
 * RViz-style visualization placeholder.
 * Renders animated laser scan dots, a TF tree visualization,
 * costmap placeholder, and live LiDAR scan arc.
 */

import { useEffect, useRef } from 'react';
import { motion }            from 'framer-motion';
import { useSim }            from '../../context/SimContext.jsx';
import { mockRos }           from '../../services/simulation/mockRosService.js';

// ── Laser scan canvas ─────────────────────────────────────────────────────────

function LaserScanCanvas({ robotX, robotY }) {
  const canvasRef  = useRef(null);
  const rangesRef  = useRef([]);

  useEffect(() => {
    const unsub = mockRos.subscribe('/scan', (msg) => {
      rangesRef.current = msg.ranges ?? [];
    });
    return unsub;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const scale = 18; // pixels per metre

    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = '#050d05';
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = 'rgba(139,195,74,0.08)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < W; i += 20) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,H); ctx.stroke(); }
    for (let j = 0; j < H; j += 20) { ctx.beginPath(); ctx.moveTo(0,j); ctx.lineTo(W,j); ctx.stroke(); }

    // Scan dots
    const ranges = rangesRef.current;
    ranges.forEach((r, i) => {
      const angle = (i * Math.PI) / 180;
      const px = cx + r * scale * Math.cos(angle);
      const py = cy - r * scale * Math.sin(angle);
      if (px < 0 || px > W || py < 0 || py > H) return;

      // Color by distance
      const t = Math.min(1, r / 3);
      const red   = Math.floor(255 * (1 - t));
      const green = Math.floor(200 * t);
      ctx.fillStyle = `rgba(${red},${green},80,0.7)`;
      ctx.fillRect(px - 1, py - 1, 2, 2);
    });

    // Robot marker
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
    ctx.fill();

    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.stroke();

    // Range rings
    [1, 2, 3].forEach((r) => {
      ctx.strokeStyle = 'rgba(139,195,74,0.15)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = 'rgba(139,195,74,0.3)';
      ctx.font = '9px monospace';
      ctx.fillText(`${r}m`, cx + r * scale + 2, cy);
    });
  }, [robotX, robotY]);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={180}
      className="w-full rounded-lg border border-cyan-500/20"
    />
  );
}

// ── TF Tree ───────────────────────────────────────────────────────────────────

function TFTree() {
  const frames = [
    { id: 'map',         parent: null,        color: '#ff6b6b' },
    { id: 'odom',        parent: 'map',       color: '#ffd700' },
    { id: 'base_link',   parent: 'odom',      color: '#4e9f3d' },
    { id: 'camera_link', parent: 'base_link', color: '#00cfff' },
    { id: 'laser',       parent: 'base_link', color: '#a78bfa' },
  ];

  return (
    <div className="rounded-lg border border-cyan-500/10 bg-black/20 p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-cyan-500/70">TF Tree</p>
      <div className="font-mono text-xs">
        {frames.map((f, i) => (
          <div key={f.id} className="flex items-center gap-1" style={{ paddingLeft: i > 0 ? (i === 1 ? 0 : (i - 1) * 14 + 14) : 0 }}>
            {f.parent && <span className="text-slate-600">└─</span>}
            <span style={{ color: f.color }}>{f.id}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function RVizPanel() {
  const { simRobot } = useSim();
  const { telemetry } = simRobot;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      className="tele-panel flex flex-col gap-3 p-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-lime-500/20 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">📊</span>
          <h2 className="text-sm font-bold tracking-widest text-lime-300 uppercase">RViz Viewer</h2>
        </div>
        <span className="rounded-full border border-cyan-500/30 bg-cyan-900/20 px-2 py-0.5 font-mono text-xs text-cyan-400">
          LiDAR active
        </span>
      </div>

      {/* Laser scan */}
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-widest text-slate-500">LaserScan · /scan</p>
        <LaserScanCanvas robotX={telemetry.x} robotY={telemetry.y} />
        <div className="mt-1 flex justify-between font-mono text-xs text-slate-600">
          <span>360 beams · 10 Hz</span>
          <span>range: 0.1 – 10 m</span>
        </div>
      </div>

      {/* Costmap placeholder */}
      <div className="rounded-lg border border-purple-500/20 bg-black/20 p-3">
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-widest text-purple-400/70">Costmap (placeholder)</p>
        <div className="flex flex-wrap gap-1.5">
          {['Global Costmap', 'Local Costmap', 'Inflation Layer', 'Obstacle Layer', 'Static Layer'].map((l) => (
            <span
              key={l}
              className="rounded border border-purple-500/20 bg-purple-900/15 px-1.5 py-0.5 font-mono text-xs text-purple-400"
            >
              {l}
            </span>
          ))}
        </div>
      </div>

      {/* TF tree */}
      <TFTree />

      <p className="text-center font-mono text-xs text-slate-600">
        RViz2 · Nav2 Costmap2D · SLAM Toolbox Visualization
      </p>
    </motion.div>
  );
}
