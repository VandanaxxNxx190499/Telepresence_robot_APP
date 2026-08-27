import { useEffect, useRef } from 'react';

/**
 * ORB-SLAM3 trajectory visualization — localization/mapping display only.
 * Does not drive navigation decisions.
 */
export function SlamMapPanel({ slamData, rosConnected, visionOnline = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#0a1628';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(34,211,238,0.15)';
    ctx.lineWidth = 1;
    for (let i = 0; i < w; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }
    for (let j = 0; j < h; j += 20) {
      ctx.beginPath();
      ctx.moveTo(0, j);
      ctx.lineTo(w, j);
      ctx.stroke();
    }

    const poses = slamData?.poses || [];
    if (poses.length < 2) {
      ctx.fillStyle = '#64748b';
      ctx.font = '11px monospace';
      ctx.fillText('SLAM trajectory (visualization only)', 8, 16);
      if (!visionOnline && !rosConnected) {
        ctx.fillText('Run: npm run dev:vision + npm run slam:demo', 8, 32);
      } else if (visionOnline) {
        ctx.fillText('Waiting for poses… run: npm run slam:demo', 8, 32);
      }
      return;
    }

    const xs = poses.map((p) => p.x);
    const ys = poses.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const pad = 20;
    const scaleX = (w - pad * 2) / (maxX - minX || 1);
    const scaleY = (h - pad * 2) / (maxY - minY || 1);
    const scale = Math.min(scaleX, scaleY);

    const toScreen = (p) => ({
      x: pad + (p.x - minX) * scale,
      y: h - pad - (p.y - minY) * scale,
    });

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    poses.forEach((p, i) => {
      const s = toScreen(p);
      if (i === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    });
    ctx.stroke();

    const last = toScreen(poses[poses.length - 1]);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(last.x, last.y, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.fillText(`${poses.length} poses · demo / ORB-SLAM3`, 8, 14);
  }, [slamData, rosConnected, visionOnline]);

  return (
    <div className="rounded-lg border border-cyan-500/20 bg-slate-950/50 p-2">
      <h3 className="mb-2 text-center font-mono text-[10px] uppercase tracking-widest text-cyan-400/80">
        Visual SLAM (ORB-SLAM3)
      </h3>
      <canvas ref={canvasRef} width={260} height={140} className="w-full rounded-md" />
      <p className="mt-1 text-center text-[9px] text-slate-500">
        Trajectory & map visualization — not used for nav decisions
      </p>
    </div>
  );
}
