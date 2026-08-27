/**
 * GazeboViewport.jsx
 * -------------------
 * CSS 3D robot scene — approximates the physical telepresence robot using
 * pure CSS transforms (no Three.js required).
 *
 * Robot geometry:
 *   - Chassis (rectangular box)
 *   - Two drive wheels
 *   - Vertical aluminium pole
 *   - Phone holder platform
 *   - Camera placeholder (blue LED)
 *   - Ultrasonic sensor (orange arc)
 *   - Grid floor
 */

import { useEffect, useRef } from 'react';
import { motion }            from 'framer-motion';
import { useSim }            from '../../context/SimContext.jsx';
import { fmtPos, fmtDeg }   from '../../services/simulation/simTelemetry.js';

// ── CSS 3D robot primitives ────────────────────────────────────────────────────

function Box({ w, h, d, color, style = {}, className = '' }) {
  return (
    <div
      className={`absolute ${className}`}
      style={{
        width:            w,
        height:           h,
        depth:            d,
        backgroundColor:  color,
        transformStyle:   'preserve-3d',
        ...style,
      }}
    />
  );
}

// ── Main viewport ──────────────────────────────────────────────────────────────

export function GazeboViewport() {
  const { simRobot } = useSim();
  const { telemetry } = simRobot;
  const robotRef = useRef(null);
  const trailRef = useRef([]);
  const canvasRef = useRef(null);

  // Derived display values
  const posX   = telemetry.x;
  const posY   = telemetry.y;
  const theta  = telemetry.theta;

  // Trail rendering on canvas
  useEffect(() => {
    trailRef.current.push({ x: posX, y: posY });
    if (trailRef.current.length > 300) trailRef.current.shift();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Draw trail
    if (trailRef.current.length > 1) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(139, 195, 74, 0.6)';
      ctx.lineWidth = 2;
      trailRef.current.forEach((pt, i) => {
        const cx = W / 2 + pt.x * 40;
        const cy = H / 2 - pt.y * 40;
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
    }

    // Draw current position dot
    const cx = W / 2 + posX * 40;
    const cy = H / 2 - posY * 40;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffd700';
    ctx.fill();
  }, [posX, posY]);

  // Robot CSS rotation from heading
  const rotDeg = -(theta * 180) / Math.PI;

  // Translate robot in viewport (pixels)
  const txPx = Math.max(-120, Math.min(120, posX * 40));
  const tyPx = Math.max(-80, Math.min(80, -posY * 40));

  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-lime-500/20 bg-gray-950"
         style={{ minHeight: 340 }}>
      {/* Header badge */}
      <div className="absolute left-3 top-3 z-10 flex items-center gap-2 rounded-lg border border-lime-500/30 bg-black/60 px-3 py-1.5 backdrop-blur-sm">
        <span className="h-2 w-2 animate-pulse rounded-full bg-lime-400" />
        <span className="font-mono text-xs text-lime-300">Gazebo Sim  |  ROS2 Humble</span>
      </div>

      {/* Coordinate readout */}
      <div className="absolute right-3 top-3 z-10 rounded-lg border border-lime-500/20 bg-black/60 px-3 py-1.5 backdrop-blur-sm">
        <div className="font-mono text-xs text-lime-400">
          x: {fmtPos(posX)} &nbsp; y: {fmtPos(posY)} &nbsp; θ: {fmtDeg(theta)}
        </div>
      </div>

      {/* 3D scene container */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: '100%', height: 300, perspective: '600px' }}
      >
        {/* Grid floor */}
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent, transparent 29px, rgba(139,195,74,0.4) 30px),' +
              'repeating-linear-gradient(90deg, transparent, transparent 29px, rgba(139,195,74,0.4) 30px)',
            backgroundSize: '30px 30px',
            transform: 'rotateX(60deg) translateZ(-30px) scale(1.8)',
            transformOrigin: 'center 80%',
          }}
        />

        {/* World frame axes (origin) */}
        <div className="absolute" style={{ left: '50%', top: '55%', transform: 'translate(-50%,-50%)' }}>
          <div style={{ position: 'absolute', width: 40, height: 2, background: 'rgba(255,80,80,0.7)', top: 0, left: 0 }} />
          <div style={{ position: 'absolute', width: 2, height: 40, background: 'rgba(80,200,80,0.7)', top: -40, left: 0 }} />
          <span style={{ position: 'absolute', top: 4, left: 44, fontSize: 9, color: 'rgba(255,80,80,0.8)', fontFamily: 'monospace' }}>X</span>
          <span style={{ position: 'absolute', top: -52, left: 4, fontSize: 9, color: 'rgba(80,200,80,0.8)', fontFamily: 'monospace' }}>Y</span>
        </div>

        {/* Trail canvas */}
        <canvas
          ref={canvasRef}
          width={420}
          height={300}
          className="absolute inset-0 m-auto opacity-80"
        />

        {/* Robot model */}
        <motion.div
          ref={robotRef}
          animate={{
            x: txPx,
            y: tyPx,
            rotate: rotDeg,
          }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="absolute"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* ── Chassis ───────────────────────────────────────────────────── */}
          <div
            style={{
              width: 52, height: 36,
              background: 'linear-gradient(135deg, #1e5128, #4e9f3d)',
              border: '2px solid rgba(139,195,74,0.6)',
              borderRadius: 6,
              boxShadow: '0 0 16px rgba(78,159,61,0.5)',
              position: 'relative',
            }}
          >
            {/* Left wheel */}
            <div style={{
              position: 'absolute', left: -10, top: 4,
              width: 10, height: 28,
              background: 'linear-gradient(135deg, #222, #444)',
              border: '1.5px solid #555',
              borderRadius: '3px 0 0 3px',
            }} />
            {/* Right wheel */}
            <div style={{
              position: 'absolute', right: -10, top: 4,
              width: 10, height: 28,
              background: 'linear-gradient(135deg, #222, #444)',
              border: '1.5px solid #555',
              borderRadius: '0 3px 3px 0',
            }} />

            {/* Ultrasonic sensor (front, orange) */}
            <div style={{
              position: 'absolute', top: -8, left: 10,
              width: 30, height: 8,
              background: 'linear-gradient(135deg, #ff8c00, #ff5500)',
              borderRadius: '4px 4px 0 0',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#ffcc00', marginRight: 4 }} />
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#ffcc00' }} />
            </div>

            {/* Vertical pole */}
            <div style={{
              position: 'absolute', left: 22, top: -60,
              width: 6, height: 60,
              background: 'linear-gradient(180deg, #aaa, #666, #444)',
              borderRadius: 3,
              border: '1px solid rgba(255,255,255,0.2)',
            }} />

            {/* Phone holder platform */}
            <div style={{
              position: 'absolute', left: 10, top: -80,
              width: 30, height: 20,
              background: 'linear-gradient(135deg, #1a3a4a, #2d6080)',
              border: '1.5px solid rgba(100,200,255,0.4)',
              borderRadius: 4,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 2,
            }}>
              {/* Phone screen (grey) */}
              <div style={{ width: 18, height: 12, background: '#334', border: '1px solid #4af', borderRadius: 2 }}>
                {/* Camera placeholder (blue LED) */}
                <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#00cfff', margin: '3px auto', boxShadow: '0 0 6px #00cfff' }} />
              </div>
            </div>

            {/* Chassis LED strip */}
            <div style={{
              position: 'absolute', bottom: 2, left: 4, right: 4, height: 3,
              background: 'linear-gradient(90deg, #4e9f3d, #8bc34a, #ffd700, #8bc34a, #4e9f3d)',
              borderRadius: 2, opacity: 0.8,
            }} />
          </div>
        </motion.div>
      </div>

      {/* Status strip */}
      <div className="absolute bottom-3 left-3 right-3 flex justify-between">
        <span className="rounded bg-black/50 px-2 py-0.5 font-mono text-xs text-lime-400">
          Physics: {simRobot.running ? '▶ RUNNING' : '⏸ PAUSED'}
        </span>
        <span className="rounded bg-black/50 px-2 py-0.5 font-mono text-xs text-amber-300">
          Behaviour: {telemetry.behaviour}
        </span>
        <span className="rounded bg-black/50 px-2 py-0.5 font-mono text-xs text-cyan-400">
          SimTime: {Math.floor(telemetry.gazebo.simTime)}s
        </span>
      </div>
    </div>
  );
}
