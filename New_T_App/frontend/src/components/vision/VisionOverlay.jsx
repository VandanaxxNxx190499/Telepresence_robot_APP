/**
 * Canvas overlay — YOLOv8 person bbox + MediaPipe face orientation indicator.
 */

import { useEffect, useRef } from 'react';

export function VisionOverlay({ vision, headPose, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!vision) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '14px monospace';
      ctx.fillText('Person follow: scanning…', 12, 24);
      return;
    }

    const persons = vision?.persons || [];
    for (const p of persons) {
      const x = (p.x - p.width / 2) * w;
      const y = (p.y - p.height / 2) * h;
      const bw = p.width * w;
      const bh = p.height * h;
      const isTarget =
        vision?.target_person &&
        p.x === vision.target_person.x &&
        p.y === vision.target_person.y;

      ctx.strokeStyle = isTarget ? '#22d3ee' : '#4ade80';
      ctx.lineWidth = isTarget ? 3 : 2;
      ctx.strokeRect(x, y, bw, bh);

      ctx.fillStyle = isTarget ? 'rgba(34,211,238,0.15)' : 'rgba(74,222,128,0.1)';
      ctx.fillRect(x, y, bw, bh);

      ctx.fillStyle = '#fff';
      ctx.font = '11px monospace';
      ctx.fillText(`person ${(p.confidence * 100).toFixed(0)}%`, x, y - 4);
    }

    if (vision?.target_person) {
      const tp = vision.target_person;
      const cx = tp.x * w;
      const cy = tp.y * h;
      const centerX = w / 2;
      const offsetX = tp.x - 0.5;

      // Center line
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(centerX, 0);
      ctx.lineTo(centerX, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Person center dot
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();

      // Steer hint: line from frame center to person
      ctx.strokeStyle = offsetX < -0.035 ? '#38bdf8' : offsetX > 0.035 ? '#fb923c' : '#4ade80';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX, cy);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      const navAction = vision?.navigation?.action;
      const steerLabel =
        navAction === 'left'
          ? '↺ TURN LEFT'
          : navAction === 'right'
            ? '↻ TURN RIGHT'
            : navAction === 'forward'
              ? '▶ FORWARD'
              : navAction === 'stop'
                ? '⏹ STOP'
                : '';
      if (steerLabel) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(8, h - 36, 200, 22);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(steerLabel, 14, h - 20);
      }
    }

    const pose = headPose || vision?.head_pose;
    if (pose?.face_detected) {
      ctx.fillStyle = 'rgba(168,85,247,0.85)';
      ctx.font = '12px monospace';
      ctx.fillText(
        `yaw ${pose.yaw}° pitch ${pose.pitch}° roll ${pose.roll}°`,
        8,
        h - 12
      );
    }
  }, [vision, headPose]);

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={480}
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${className}`}
    />
  );
}
