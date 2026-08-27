import { useEffect, useState } from 'react';
import { StatusBadge } from '../ui/StatusBadge.jsx';
import { UltrasonicDisplay } from '../robot/UltrasonicDisplay.jsx';
import { ObstacleBanner } from '../robot/ObstacleBanner.jsx';
import {
  getRobotDisplayTarget,
  getSavedEspIp,
  saveEspIp,
} from '../../utils/robotConfig.js';

function formatAge(lastUpdate) {
  if (!lastUpdate) return '--';
  const sec = Math.round((Date.now() - lastUpdate) / 1000);
  if (sec < 2) return 'just now';
  return `${sec}s ago`;
}

export function RobotConnectionPanel({
  wifiConnected,
  error,
  lastUpdate,
  status,
  storedEntries,
  onEspIpChange,
  onRetry,
  distance,
}) {
  const [espIp, setEspIp] = useState(getSavedEspIp);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setEspIp(getSavedEspIp());
  }, []);

  const obstacle = status?.obstacle;
  const frontDistance = distance ?? status?.distance;

  const handleSaveIp = async () => {
    setSaving(true);
    const ip = saveEspIp(espIp);
    try {
      const host = ip.startsWith('http') ? ip : ip ? `http://${ip}` : '';
      await fetch('/api/robot-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: host }),
      });
    } catch {
      /* backend may be offline in direct mode */
    }
    onEspIpChange?.();
    setSaving(false);
  };

  return (
    <div className="tele-panel space-y-4 p-4">
      <h2 className="text-center text-lg font-semibold text-lime-300">📡 Robot & Sensors</h2>

      <div className="rounded-lg border border-lime-400/25 bg-black/25 p-3">
        <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-lime-300/80">
          ESP8266 IP address
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            className="flex-1 rounded border border-lime-400/30 bg-black/40 px-2 py-1.5 text-sm text-lime-100 placeholder:text-lime-200/30"
            placeholder="e.g. 192.168.1.45"
            value={espIp}
            onChange={(e) => setEspIp(e.target.value)}
          />
          <button
            type="button"
            className="tele-btn shrink-0 px-3 text-xs"
            onClick={handleSaveIp}
            disabled={saving}
          >
            {saving ? '…' : 'Save'}
          </button>
        </div>
        <p className="mt-1.5 text-[10px] text-lime-200/50">
          Laptop and ESP must be on the same WiFi. Target: {getRobotDisplayTarget()}
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/50 bg-red-900/40 px-3 py-2 text-center text-sm text-red-200">
          <strong>ESP not reachable</strong>
          <br />
          {error}
          <ul className="mt-2 list-inside list-disc text-left text-xs text-red-300/90">
            <li>Check the IP above matches your ESP (Serial Monitor or router)</li>
            <li>ESP and laptop on same WiFi network</li>
            <li>Backend running: <code>npm run start</code></li>
            <li>Test in browser: <code>{getRobotDisplayTarget()}/status</code></li>
          </ul>
          {onRetry && (
            <button type="button" className="tele-btn mt-2 w-full text-xs" onClick={onRetry}>
              Retry connection
            </button>
          )}
        </div>
      )}

      <ObstacleBanner obstacle={obstacle} state={status?.state} distance={frontDistance} />

      <UltrasonicDisplay distance={frontDistance} obstacle={obstacle} label="Front ultrasonic" />

      <div className="grid grid-cols-2 gap-2 text-center text-xs">
        <div className="rounded-lg border border-lime-400/20 bg-black/20 p-2">
          <div className="text-lime-300/70">ESP link</div>
          <div className={`mt-1 font-bold ${wifiConnected ? 'text-emerald-300' : 'text-red-400'}`}>
            {wifiConnected ? 'Connected' : 'Offline'}
          </div>
          <div className="mt-0.5 text-[10px] text-lime-200/50">Updated {formatAge(lastUpdate)}</div>
        </div>
        <div className="rounded-lg border border-lime-400/20 bg-black/20 p-2">
          <div className="text-lime-300/70">Stored on laptop</div>
          <div className="mt-1 font-bold text-amber-300">{storedEntries ?? 0}</div>
          <div className="mt-0.5 text-[10px] text-lime-200/50">telemetry snapshots</div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <StatusBadge
          label={`Mode: ${status?.mode || 'MANUAL'}`}
          status={status?.mode === 'MANUAL' ? 'online' : 'connecting'}
        />
        <StatusBadge
          label={`Motion: ${status?.state || 'STOPPED'}`}
          status={status?.state === 'STOPPED' ? 'offline' : 'online'}
        />
      </div>
    </div>
  );
}
