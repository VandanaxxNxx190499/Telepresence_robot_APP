/**
 * ROSMonitor.jsx
 * ---------------
 * Right panel — real-time ROS2 topic monitor.
 * Subscribes to the mockRosService and displays live topic data,
 * publish frequencies, and connection status.
 */

import { useEffect, useState } from 'react';
import { motion }              from 'framer-motion';
import { useSim }              from '../../context/SimContext.jsx';
import { mockRos, SIM_TOPICS } from '../../services/simulation/mockRosService.js';

// ── Topic row helpers ─────────────────────────────────────────────────────────

function TopicRow({ topic, data, hz }) {
  return (
    <div className="rounded-lg border border-lime-500/10 bg-black/30 p-2.5">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="font-mono text-xs text-cyan-300">{topic}</span>
        <span className="rounded-full bg-lime-900/40 px-2 py-0.5 font-mono text-xs text-lime-400">
          {hz ?? 0} Hz
        </span>
      </div>
      <div className="font-mono text-xs text-slate-400 leading-relaxed whitespace-pre-wrap break-all">
        {data}
      </div>
    </div>
  );
}

function formatCmdVel(msg) {
  if (!msg) return 'no data';
  const lin = msg.linear?.x?.toFixed(3) ?? '0.000';
  const ang = msg.angular?.z?.toFixed(3) ?? '0.000';
  return `linear.x:  ${lin} m/s\nangular.z: ${ang} rad/s`;
}

function formatOdom(msg) {
  if (!msg) return 'no data';
  const p = msg.pose?.pose?.position;
  const t = msg.twist?.twist;
  if (!p) return 'waiting...';
  return `pos: (${p.x.toFixed(2)}, ${p.y.toFixed(2)})\nvel: lin=${(t?.linear?.x ?? 0).toFixed(3)}  ang=${(t?.angular?.z ?? 0).toFixed(3)}`;
}

function formatScan(msg) {
  if (!msg?.ranges?.length) return 'no scan data';
  const count = msg.ranges.length;
  const min   = Math.min(...msg.ranges).toFixed(2);
  const max   = Math.max(...msg.ranges).toFixed(2);
  return `beams: ${count}\nrange: ${min} – ${max} m`;
}

function formatMap(msg) {
  if (!msg) return 'no map';
  return `size:  ${msg.info?.width}×${msg.info?.height} cells\nres:   ${msg.info?.resolution} m/px\nstatus: ${msg.status}`;
}

function formatTF(msg) {
  if (!msg?.transforms?.length) return 'no transforms';
  return msg.transforms
    .map((t) => `${t.header?.frame_id} → ${t.child_frame_id}`)
    .join('\n');
}

// ── Component ──────────────────────────────────────────────────────────────────

export function ROSMonitor() {
  const { rosFreq } = useSim();

  const [topicData, setTopicData] = useState({
    [SIM_TOPICS.CMD_VEL]: null,
    [SIM_TOPICS.ODOM]:    null,
    [SIM_TOPICS.SCAN]:    null,
    [SIM_TOPICS.MAP]:     null,
    [SIM_TOPICS.TF]:      null,
  });

  // Subscribe to all topics
  useEffect(() => {
    const unsubs = Object.values(SIM_TOPICS).map((topic) =>
      mockRos.subscribe(topic, (msg) => {
        setTopicData((prev) => ({ ...prev, [topic]: msg }));
      })
    );
    return () => unsubs.forEach((fn) => fn());
  }, []);

  const topics = [
    { topic: SIM_TOPICS.CMD_VEL, fmt: formatCmdVel },
    { topic: SIM_TOPICS.ODOM,    fmt: formatOdom },
    { topic: SIM_TOPICS.SCAN,    fmt: formatScan },
    { topic: SIM_TOPICS.MAP,     fmt: formatMap },
    { topic: SIM_TOPICS.TF,      fmt: formatTF },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="tele-panel flex flex-col gap-3 p-4 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-lime-500/20 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">📡</span>
          <h2 className="text-sm font-bold tracking-widest text-lime-300 uppercase">ROS Monitor</h2>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-lime-500/30 bg-lime-900/30 px-2.5 py-1">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime-400" />
          <span className="font-mono text-xs text-lime-300">ROS2 Active</span>
        </div>
      </div>

      {/* ROS system stats */}
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { label: 'Nodes',    value: '6' },
          { label: 'Topics',   value: '12' },
          { label: 'Services', value: '4' },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-lg border border-lime-500/10 bg-black/20 py-2 text-center">
            <div className="font-mono text-base font-bold text-lime-300">{value}</div>
            <div className="text-xs text-slate-500">{label}</div>
          </div>
        ))}
      </div>

      {/* Topic list */}
      <div className="flex flex-col gap-2 overflow-y-auto" style={{ maxHeight: 380 }}>
        {topics.map(({ topic, fmt }) => (
          <TopicRow
            key={topic}
            topic={topic}
            data={fmt(topicData[topic])}
            hz={rosFreq[topic]}
          />
        ))}
      </div>

      {/* Active transforms legend */}
      <div className="rounded-lg border border-lime-500/10 bg-black/20 p-2.5">
        <p className="mb-1.5 text-xs font-semibold tracking-widest text-lime-500/70 uppercase">TF Frames</p>
        <div className="flex flex-wrap gap-1">
          {['map', 'odom', 'base_link', 'camera_link', 'laser'].map((f) => (
            <span
              key={f}
              className="rounded border border-cyan-500/30 bg-cyan-900/20 px-1.5 py-0.5 font-mono text-xs text-cyan-400"
            >
              {f}
            </span>
          ))}
        </div>
      </div>

      {/* ROS version tag */}
      <div className="text-center">
        <span className="font-mono text-xs text-slate-600">
          ROS2 Humble Hawksbill · rosbridge_suite 1.3
        </span>
      </div>
    </motion.div>
  );
}
