/**
 * SimTelemetryPanel.jsx
 * ----------------------
 * Full telemetry card grid for the Simulation tab.
 * Displays: position, velocity, heading, battery, sensor status,
 * ROS status, Gazebo status, simulation time, current behaviour.
 */

import { motion }           from 'framer-motion';
import { useSim }           from '../../context/SimContext.jsx';
import {
  fmtPos, fmtDeg, fmtVel, fmtAngVel, fmtSimTime,
} from '../../services/simulation/simTelemetry.js';

// ── Sub-components ─────────────────────────────────────────────────────────────

function TeleCard({ icon, title, children, glow = false }) {
  return (
    <div
      className="rounded-xl border border-lime-500/15 bg-black/30 p-3 backdrop-blur-sm"
      style={{ boxShadow: glow ? '0 0 12px rgba(78,159,61,0.12)' : undefined }}
    >
      <div className="mb-2 flex items-center gap-1.5">
        <span className="text-sm">{icon}</span>
        <span className="text-xs font-semibold uppercase tracking-widest text-lime-500/70">{title}</span>
      </div>
      {children}
    </div>
  );
}

function Row({ label, value, color = 'text-slate-200' }) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="font-mono text-xs text-slate-500">{label}</span>
      <span className={`font-mono text-xs font-bold ${color}`}>{value ?? '—'}</span>
    </div>
  );
}

function BatteryBar({ percent }) {
  const color =
    percent > 60 ? '#4e9f3d' :
    percent > 30 ? '#ffd700' : '#dc3545';
  return (
    <div className="mt-1.5">
      <div className="mb-1 flex items-center justify-between">
        <span className="font-mono text-xs text-slate-500">Level</span>
        <span className="font-mono text-sm font-bold" style={{ color }}>
          {percent.toFixed(1)}%
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800/60 border border-slate-700/50">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${percent}%`, background: `linear-gradient(90deg, ${color}88, ${color})` }}
        />
      </div>
    </div>
  );
}

function StatusDot({ status }) {
  const map = {
    nominal:   { color: 'bg-lime-400', label: 'Nominal' },
    simulated: { color: 'bg-cyan-400', label: 'Simulated' },
    running:   { color: 'bg-lime-400 animate-pulse', label: 'Running' },
    offline:   { color: 'bg-red-500', label: 'Offline' },
    warning:   { color: 'bg-amber-400 animate-pulse', label: 'Warning' },
  };
  const cfg = map[status] ?? map.offline;
  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-300">
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.color}`} />
      {cfg.label}
    </span>
  );
}

// ── Component ──────────────────────────────────────────────────────────────────

export function SimTelemetryPanel() {
  const { simRobot } = useSim();
  const { telemetry } = simRobot;

  const isMoving = Math.abs(telemetry.linearVel) > 0.01 || Math.abs(telemetry.angularVel) > 0.01;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.1 }}
      className="tele-panel p-4"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between border-b border-lime-500/20 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">📈</span>
          <h2 className="text-sm font-bold tracking-widest text-lime-300 uppercase">Simulation Telemetry</h2>
        </div>
        <div className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs ${
          isMoving
            ? 'border-lime-500/40 bg-lime-900/30 text-lime-300'
            : 'border-slate-600/40 bg-slate-800/30 text-slate-400'
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${isMoving ? 'bg-lime-400 animate-pulse' : 'bg-slate-500'}`} />
          {telemetry.behaviour}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4">
        {/* Position */}
        <TeleCard icon="📍" title="Position" glow>
          <Row label="X"       value={fmtPos(telemetry.x)}    color="text-red-400" />
          <Row label="Y"       value={fmtPos(telemetry.y)}    color="text-green-400" />
          <Row label="Heading" value={fmtDeg(telemetry.theta)} color="text-cyan-400" />
        </TeleCard>

        {/* Velocity */}
        <TeleCard icon="⚡" title="Velocity">
          <Row label="Linear"  value={fmtVel(telemetry.linearVel)}    color={Math.abs(telemetry.linearVel)  > 0.01 ? 'text-lime-300' : 'text-slate-400'} />
          <Row label="Angular" value={fmtAngVel(telemetry.angularVel)} color={Math.abs(telemetry.angularVel) > 0.01 ? 'text-amber-300' : 'text-slate-400'} />
          <Row label="Speed ×" value={`${simRobot.speed}×`}             color="text-slate-300" />
        </TeleCard>

        {/* Battery */}
        <TeleCard icon="🔋" title="Battery">
          <BatteryBar percent={telemetry.battery} />
          <Row label="Est. Runtime" value="~4h 20m" />
        </TeleCard>

        {/* Sensors */}
        <TeleCard icon="🔭" title="Sensors">
          {Object.entries(telemetry.sensors).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between py-0.5">
              <span className="font-mono text-xs text-slate-500 capitalize">{k}</span>
              <StatusDot status={v} />
            </div>
          ))}
        </TeleCard>

        {/* ROS Status */}
        <TeleCard icon="📡" title="ROS2">
          <Row label="Status"   value={telemetry.ros.status}       color="text-lime-400" />
          <Row label="Nodes"    value={telemetry.ros.nodeCount}     />
          <Row label="Topics"   value={telemetry.ros.topicCount}    />
          <Row label="Services" value={telemetry.ros.serviceCount}  />
        </TeleCard>

        {/* Gazebo Status */}
        <TeleCard icon="🎮" title="Gazebo">
          <Row label="Status"  value={telemetry.gazebo.status}              color="text-lime-400" />
          <Row label="RTF"     value={telemetry.gazebo.realTime.toFixed(2)} color="text-cyan-400" />
          <Row label="Sim Time" value={fmtSimTime(telemetry.gazebo.simTime)} color="text-amber-300" />
        </TeleCard>

        {/* Sim Time large display */}
        <TeleCard icon="⏱️" title="Sim Time" glow>
          <div className="flex flex-col items-center justify-center py-2">
            <div className="font-mono text-2xl font-bold text-lime-300 tracking-wider">
              {fmtSimTime(telemetry.gazebo.simTime)}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {simRobot.running ? '▶ Running' : '⏸ Paused'}
            </div>
          </div>
        </TeleCard>

        {/* Behaviour */}
        <TeleCard icon="🧠" title="Behaviour">
          <div className="flex flex-col items-center justify-center py-2">
            <div className="mb-1 text-center text-sm font-bold text-slate-200">
              {telemetry.behaviour}
            </div>
            <div className={`h-2 w-2 rounded-full ${isMoving ? 'bg-lime-400 animate-pulse' : 'bg-slate-600'}`} />
            <div className="mt-2 text-xs text-slate-500">Nav2 Stack</div>
          </div>
        </TeleCard>
      </div>
    </motion.div>
  );
}
