import { StatusBadge } from '../ui/StatusBadge.jsx';

const ACTION_LABELS = {
  forward: '▶ Forward',
  backward: '◀ Backward',
  left: '↺ Left',
  right: '↻ Right',
  stop: '⏹ Stop',
};

export function PersonFollowPanel({
  visionOnline,
  visionRunning,
  framesAnalyzed,
  cameraSource,
  personDetected,
  targetPerson,
  navigation,
  ultrasonicDistance,
  error,
  activeMotion,
}) {
  const nav = navigation;
  const action = nav?.action || 'stop';
  const reason = nav?.reason || 'waiting for camera…';

  const bboxArea = targetPerson
    ? (targetPerson.width * targetPerson.height * 100).toFixed(1)
    : null;

  const personX = targetPerson ? (targetPerson.x * 100).toFixed(0) : null;
  const steerHint =
    targetPerson && targetPerson.x < 0.465
      ? 'Person left → robot turns left'
      : targetPerson && targetPerson.x > 0.535
        ? 'Person right → robot turns right'
        : targetPerson
          ? 'Person centered → forward'
          : null;

  return (
    <div className="rounded-lg border border-amber-400/30 bg-amber-950/25 p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-mono text-xs uppercase tracking-widest text-amber-300">
          Person Follow Pipeline
        </h3>
        <StatusBadge
          label={visionRunning ? 'Analyzing' : visionOnline ? 'Ready' : 'Offline'}
          status={visionOnline ? (visionRunning ? 'connecting' : 'online') : 'offline'}
          pulse={visionRunning}
        />
      </div>

      {error && (
        <p className="mb-2 rounded border border-red-500/40 bg-red-900/30 px-2 py-1.5 text-[11px] text-red-200">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div className="rounded border border-amber-400/15 bg-black/20 p-2">
          <div className="text-amber-200/60">Vision service</div>
          <div className={visionOnline ? 'font-bold text-emerald-300' : 'font-bold text-red-400'}>
            {visionOnline ? 'Online' : 'Offline'}
          </div>
        </div>
        <div className="rounded border border-amber-400/15 bg-black/20 p-2">
          <div className="text-amber-200/60">Camera source</div>
          <div className="font-bold text-cyan-300">{cameraSource}</div>
        </div>
        <div className="rounded border border-amber-400/15 bg-black/20 p-2">
          <div className="text-amber-200/60">Person detected</div>
          <div className={personDetected ? 'font-bold text-emerald-300' : 'font-bold text-slate-400'}>
            {personDetected
              ? `Yes (${(targetPerson.confidence * 100).toFixed(0)}%)`
              : 'No'}
          </div>
        </div>
        <div className="rounded border border-amber-400/15 bg-black/20 p-2">
          <div className="text-amber-200/60">Frames analyzed</div>
          <div className="font-bold text-amber-300">{framesAnalyzed}</div>
        </div>
        <div className="rounded border border-amber-400/15 bg-black/20 p-2">
          <div className="text-amber-200/60">Person X position</div>
          <div className="font-bold text-cyan-300">
            {personX != null ? `${personX}% (50% = center)` : '--'}
          </div>
        </div>
        <div className="rounded border border-amber-400/15 bg-black/20 p-2">
          <div className="text-amber-200/60">Person size (frame %)</div>
          <div className="font-bold text-lime-300">{bboxArea != null ? `${bboxArea}%` : '--'}</div>
        </div>
        <div className="rounded border border-amber-400/15 bg-black/20 p-2">
          <div className="text-amber-200/60">Ultrasonic</div>
          <div className="font-bold text-cyan-300">
            {ultrasonicDistance != null ? `${ultrasonicDistance} cm` : '--'}
          </div>
        </div>
        <div className="col-span-2 rounded border border-cyan-400/20 bg-cyan-950/20 p-2">
          <div className="text-cyan-200/60">Lateral tracking</div>
          <div className="font-bold text-cyan-200">{steerHint || 'Waiting for person…'}</div>
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-lime-400/25 bg-lime-900/20 p-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-lime-300/70">Nav command</span>
          <span className="font-bold text-lime-200">{ACTION_LABELS[action] || action}</span>
        </div>
        <p className="mt-1 text-[10px] text-lime-200/60">{reason}</p>
        {activeMotion && (
          <p className="mt-1 text-[10px] text-emerald-300">
            ESP motion sent: <strong>{activeMotion}</strong>
          </p>
        )}
      </div>

      <p className="mt-2 text-[10px] text-amber-200/50">
        Person left → turn left · Person right → turn right · Centered → forward · &lt;15 cm → stop
      </p>
    </div>
  );
}
