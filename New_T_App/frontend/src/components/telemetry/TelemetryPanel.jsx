import { GlassCard } from '../ui/GlassCard.jsx';
import { StatusBadge } from '../ui/StatusBadge.jsx';

function Row({ label, value, highlight }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-700/40 py-2 last:border-0">
      <span className="font-mono text-xs text-slate-500">{label}</span>
      <span
        className={`font-display text-sm font-semibold ${highlight || 'text-slate-200'}`}
      >
        {value ?? '--'}
      </span>
    </div>
  );
}

export function TelemetryPanel({ status, wifiConnected, rtcStatus, signalingStatus }) {
  const motionColor = {
    FORWARD: 'text-cyan-400',
    BACKWARD: 'text-amber-400',
    LEFT: 'text-purple-400',
    RIGHT: 'text-purple-400',
    STOPPED: 'text-slate-400',
  };

  return (
    <GlassCard glow className="space-y-1">
      <h3 className="mb-3 font-display text-sm font-semibold tracking-widest text-cyan-400">
        TELEMETRY
      </h3>
      <Row label="Distance" value={status.distance != null ? `${status.distance} cm` : null} />
      <Row
        label="Obstacle"
        value={status.obstacle ? 'DETECTED' : 'Clear'}
        highlight={status.obstacle ? 'text-red-400' : 'text-emerald-400'}
      />
      <Row label="Mode" value={status.mode} highlight={status.mode === 'AUTO' ? 'text-purple-400' : ''} />
      <Row
        label="Motion"
        value={status.state}
        highlight={motionColor[status.state] || 'text-slate-200'}
      />
      <Row label="Speed" value={status.speed} />

      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-700/40 pt-3">
        <StatusBadge
          label="Robot link"
          status={wifiConnected ? 'online' : 'offline'}
        />
        <StatusBadge
          label={`RTC: ${rtcStatus}`}
          status={rtcStatus === 'connected' ? 'online' : 'connecting'}
        />
        <StatusBadge label={`SIG: ${signalingStatus}`} status={signalingStatus === 'in-room' ? 'online' : 'offline'} />
      </div>
    </GlassCard>
  );
}
