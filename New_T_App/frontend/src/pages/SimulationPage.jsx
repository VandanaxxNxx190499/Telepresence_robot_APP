/**
 * SimulationPage.jsx
 * -------------------
 * Full Gazebo + ROS2 simulation page.
 * Route: /#/simulation
 *
 * Layout:
 *   Header
 *   ┌─────────────┬──────────────────────────┬───────────────┐
 *   │ SimControls │ GazeboViewport (centre)  │ ROSMonitor    │
 *   └─────────────┴──────────────────────────┴───────────────┘
 *   ┌──────────────────────────┬─────────────────────────────┐
 *   │ SlamPanel                │ RVizPanel                   │
 *   └──────────────────────────┴─────────────────────────────┘
 *   AIModulePanel (full width)
 *   ┌──────────────────────────┬─────────────────────────────┐
 *   │ SimTelemetryPanel        │ SimLogPanel                 │
 *   └──────────────────────────┴─────────────────────────────┘
 */

import { Link }                from 'react-router-dom';
import { motion }              from 'framer-motion';
import { SimProvider }         from '../context/SimContext.jsx';
import { GazeboViewport }      from '../components/simulation/GazeboViewport.jsx';
import { SimControls }         from '../components/simulation/SimControls.jsx';
import { ROSMonitor }          from '../components/simulation/ROSMonitor.jsx';
import { SlamPanel }           from '../components/simulation/SlamPanel.jsx';
import { RVizPanel }           from '../components/simulation/RVizPanel.jsx';
import { AIModulePanel }       from '../components/simulation/AIModulePanel.jsx';
import { SimTelemetryPanel }   from '../components/simulation/SimTelemetryPanel.jsx';
import { SimLogPanel }         from '../components/simulation/SimLogPanel.jsx';

// ── Inner layout (needs SimContext) ───────────────────────────────────────────

function SimLayout() {
  return (
    <div className="mx-auto max-w-[1600px] p-4 md:p-5">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="text-center sm:text-left">
            <h1 className="tele-title">🤖 Simulation Environment</h1>
            <p className="mt-1 text-sm text-lime-200/70">
              ROS2 Humble · Gazebo Harmonic · SLAM Toolbox · Nav2
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status badges */}
            {[
              { label: 'Gazebo',   color: 'border-lime-500/40 bg-lime-900/30 text-lime-300' },
              { label: 'ROS2',     color: 'border-cyan-500/40 bg-cyan-900/20 text-cyan-300' },
              { label: 'Nav2',     color: 'border-purple-500/40 bg-purple-900/20 text-purple-300' },
              { label: 'SLAM',     color: 'border-amber-500/40 bg-amber-900/20 text-amber-300' },
            ].map(({ label, color }) => (
              <span
                key={label}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs ${color}`}
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current opacity-80" />
                {label}
              </span>
            ))}

            {/* Back button */}
            <Link to="/">
              <button
                type="button"
                className="rounded-full border border-lime-500/30 bg-lime-900/20 px-4 py-1.5 text-xs font-semibold text-lime-300 transition-all hover:bg-lime-500/20"
              >
                ← Back
              </button>
            </Link>
          </div>
        </div>

        {/* Info bar */}
        <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-900/10 px-4 py-2.5 text-sm text-amber-200/80">
          <span className="mr-2 font-bold text-amber-300">ℹ️ Research Platform:</span>
          This simulation is completely independent from the physical robot.
          WASD / arrow keys control the simulated robot only. No ESP8266 communication occurs here.
        </div>
      </motion.header>

      {/* ── Row 1: Controls | Gazebo | ROS Monitor ─────────────────────────── */}
      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-[240px_1fr_240px]">
        <SimControls />
        <GazeboViewport />
        <ROSMonitor />
      </div>

      {/* ── Row 2: SLAM | RViz ─────────────────────────────────────────────── */}
      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <SlamPanel />
        <RVizPanel />
      </div>

      {/* ── Row 3: AI Modules (full width) ────────────────────────────────── */}
      <div className="mb-4">
        <AIModulePanel />
      </div>

      {/* ── Row 4: Telemetry | Log ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_400px]">
        <SimTelemetryPanel />
        <SimLogPanel />
      </div>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-6 border-t border-lime-500/10 pt-4 text-center font-mono text-xs text-slate-600"
      >
        AI Telepresence Robot · Phase 2 Research Platform · M.Tech Project
        &nbsp;·&nbsp; ROS2 Humble Hawksbill · Gazebo Harmonic · Nav2 · SLAM Toolbox · YOLOv8 · MediaPipe
      </motion.footer>
    </div>
  );
}

// ── Exported page (wraps SimProvider) ────────────────────────────────────────

export function SimulationPage() {
  return (
    <SimProvider>
      <SimLayout />
    </SimProvider>
  );
}
