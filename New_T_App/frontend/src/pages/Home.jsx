import { useState }     from 'react';
import { Link }          from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { DEFAULT_ROOM_ID } from '../utils/constants.js';

const TAB_REAL = 'real';
const TAB_SIM  = 'sim';

export function Home() {
  const room = DEFAULT_ROOM_ID;
  const [activeTab, setActiveTab] = useState(TAB_REAL);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="tele-panel w-full max-w-md p-8"
      >
        {/* Title */}
        <h1 className="tele-title mb-1 text-center text-2xl">🤖 Telepresence Robot</h1>
        <p className="mb-5 text-center text-sm text-lime-200/70">AI-Enabled Research Platform</p>

        {/* Tab switcher */}
        <div className="mb-6 flex overflow-hidden rounded-xl border border-lime-500/25 bg-black/30">
          {[
            { id: TAB_REAL, label: '🤖 Real Robot',  sub: 'Physical ESP8266' },
            { id: TAB_SIM,  label: '🧪 Simulation',  sub: 'ROS2 + Gazebo' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-1 flex-col items-center py-3 text-sm font-semibold transition-all ${
                activeTab === tab.id
                  ? 'bg-gradient-to-br from-tele-primary to-tele-accent text-white shadow-inner'
                  : 'text-lime-300/60 hover:bg-lime-900/20'
              }`}
            >
              {tab.label}
              <span className={`mt-0.5 text-xs font-normal ${activeTab === tab.id ? 'text-lime-100/70' : 'text-slate-600'}`}>
                {tab.sub}
              </span>
            </button>
          ))}
        </div>

        {/* Tab content */}
        <AnimatePresence mode="wait">
          {activeTab === TAB_REAL && (
            <motion.div
              key="real"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
            >
              {/* ── Existing real-robot links (unchanged) ── */}
              <Link to={`/operator?room=${room}`} className="mb-3 block">
                <button type="button" className="tele-btn tele-btn-active w-full py-3">
                  💻 Laptop Operator
                </button>
              </Link>
              <p className="mb-4 text-center text-xs text-lime-200/60">Video + robot control + telemetry</p>

              <Link to={`/viewer?room=${room}`} className="block">
                <button type="button" className="tele-btn w-full py-3">
                  📱 Mobile Camera
                </button>
              </Link>
              <p className="mt-2 text-center text-xs text-lime-200/60">Video only — mount on robot</p>

              <p className="mt-6 border-t border-lime-500/20 pt-4 text-center text-xs text-lime-200/50">
                Room: <code className="text-amber-300">{room}</code>
                <br /><br />
                Direct links (bookmark these):
                <br />
                <code className="text-amber-200/90">/#/operator?room={room}</code>
              </p>
            </motion.div>
          )}

          {activeTab === TAB_SIM && (
            <motion.div
              key="sim"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.25 }}
              className="text-center"
            >
              <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-900/10 p-3 text-xs text-amber-200/80">
                <span className="font-bold text-amber-300">Research Platform</span>
                <br />
                Independent from physical robot. Uses ROS2 mock data &amp; Gazebo physics.
              </div>

              <Link to="/simulation" className="block">
                <button
                  type="button"
                  className="tele-btn w-full py-4 text-base"
                  style={{ background: 'linear-gradient(135deg, #1a3a4a, #2d6080)', boxShadow: '0 4px 20px rgba(0,180,255,0.25)' }}
                >
                  🧪 Open Simulation
                </button>
              </Link>
              <p className="mt-2 text-xs text-lime-200/60">Gazebo · ROS2 · SLAM · AI Modules</p>

              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-lime-500/10 pt-4">
                {[
                  { icon: '🗺️', label: 'SLAM Toolbox' },
                  { icon: '🤖', label: 'Nav2 Stack' },
                  { icon: '👁️', label: 'YOLOv8 Vision' },
                  { icon: '🎤', label: 'Voice Commands' },
                  { icon: '✋', label: 'Gesture Recognition' },
                  { icon: '🛡️', label: 'Obstacle Avoidance' },
                ].map(({ icon, label }) => (
                  <div
                    key={label}
                    className="flex items-center gap-2 rounded-lg border border-lime-500/10 bg-black/20 px-3 py-2 text-xs text-slate-400"
                  >
                    <span>{icon}</span>
                    <span>{label}</span>
                  </div>
                ))}
              </div>

              <p className="mt-4 font-mono text-xs text-slate-600">
                ROS2 Humble · Gazebo Harmonic · M.Tech Research
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
