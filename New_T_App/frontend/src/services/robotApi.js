/**
 * ESP8266 robot HTTP API client (via laptop proxy or direct LAN URL).
 */

import { buildRobotUrl, getRobotDisplayTarget } from '../utils/robotConfig.js';

async function robotFetch(path, options = {}) {
  const url = buildRobotUrl(path);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);

  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const contentType = res.headers.get('content-type') || '';

    if (!res.ok) {
      let detail = '';
      try {
        const errBody = await res.json();
        detail = errBody.error || errBody.message || '';
      } catch {
        detail = await res.text().catch(() => '');
      }
      throw new Error(detail || `Robot API ${res.status}`);
    }

    if (contentType.includes('application/json') || path === '/status') {
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch {
        return parseLooseStatus(text);
      }
    }

    return { ok: true };
  } catch (err) {
    clearTimeout(timeout);
    if (err.name === 'AbortError') {
      throw new Error(`Robot timeout — check WiFi and ${getRobotDisplayTarget()}`);
    }
    throw err;
  }
}

function parseLooseStatus(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith('{')) {
    try {
      return normalizeStatus(JSON.parse(trimmed));
    } catch {
      return { raw: trimmed };
    }
  }

  const out = {};
  for (const part of trimmed.split(/[,;&\s]+/)) {
    const [k, v] = part.split('=');
    if (!k || v === undefined) continue;
    const key = k.trim().toLowerCase();
    const val = v.trim();
    if (key === 'distance' || key === 'dist' || key === 'ultrasonic') {
      out.distance = Number(val);
    } else if (key === 'obstacle') {
      out.obstacle = val === '1' || val.toLowerCase() === 'true';
    } else if (key === 'speed') {
      out.speed = Number(val);
    } else if (key === 'mode') {
      out.mode = val.toUpperCase();
    } else if (key === 'state') {
      out.state = val.toUpperCase();
    }
  }
  return normalizeStatus(out);
}

import { OBSTACLE_STOP_CM } from '../utils/constants.js';

export function normalizeStatus(data) {
  const distance = data.distance ?? data.dist ?? data.ultrasonic ?? data.range ?? null;
  return {
    distance,
    obstacle: Boolean(data.obstacle) || (distance != null && distance < OBSTACLE_STOP_CM),
    speed: data.speed ?? null,
    mode: (data.mode || 'MANUAL').toUpperCase(),
    state: (data.state || 'STOPPED').toUpperCase(),
  };
}

export const robotApi = {
  getStatus: async () => normalizeStatus(await robotFetch('/status')),

  forward: () => robotFetch('/forward'),
  backward: () => robotFetch('/backward'),
  left: () => robotFetch('/left'),
  right: () => robotFetch('/right'),
  stop: () => robotFetch('/stop'),

  setSpeed: (value) => robotFetch(`/speed?value=${encodeURIComponent(value)}`),

  autoOn: () => robotFetch('/auto_on'),
  autoOff: () => robotFetch('/auto_off'),
};

export default robotApi;
