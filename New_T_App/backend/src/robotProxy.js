/**
 * Proxy HTTP requests from laptop UI → ESP8266 on LAN.
 * Avoids browser CORS issues and logs telemetry on the laptop.
 */

import { appendTelemetry } from './telemetryStore.js';

let robotBaseOverride = null;

function resolveRobotBase(hostParam) {
  if (hostParam) {
    const host = String(hostParam).trim().replace(/\/$/, '');
    if (host.startsWith('http://') || host.startsWith('https://')) return host;
    return `http://${host}`;
  }
  if (robotBaseOverride) return robotBaseOverride;
  return process.env.ROBOT_API_URL || 'http://192.168.1.12';
}

const TIMEOUT_MS = 4000;

export function setRobotBaseUrl(url) {
  const trimmed = (url || '').trim();
  robotBaseOverride = trimmed || null;
  return getRobotBaseUrl();
}

export function getRobotBaseUrl(hostParam) {
  return resolveRobotBase(hostParam);
}

/**
 * @param {string} robotPath e.g. "/status" or "/forward"
 * @param {string} [query] e.g. "value=512"
 */
export async function proxyToRobot(robotPath, query = '', hostParam) {
  const base = resolveRobotBase(hostParam);
  const url = `${base}${robotPath}${query ? `?${query}` : ''}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('json') || robotPath === '/status';

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`ESP ${res.status}${body ? `: ${body.slice(0, 80)}` : ''}`);
    }

    if (isJson) {
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        data = parseLooseStatus(text);
      }

      if (robotPath === '/status' && data) {
        appendTelemetry({ source: 'esp', ...normalizeStatus(data) });
      }

      return { data, contentType: 'application/json' };
    }

    const text = await res.text();
    return { data: text, contentType: contentType || 'text/plain' };
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      throw new Error(`Robot timeout — is ESP online at ${base}?`);
    }
    throw err;
  }
}

/** Some ESP firmware returns plain key=value text instead of JSON */
function parseLooseStatus(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return { raw: trimmed };
    }
  }

  const out = { raw: trimmed };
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
  return out;
}

function normalizeStatus(data) {
  return {
    distance: data.distance ?? data.dist ?? data.ultrasonic ?? data.range ?? null,
    distanceLeft: data.distanceLeft ?? data.left ?? data.dist_left ?? null,
    distanceRight: data.distanceRight ?? data.right ?? data.dist_right ?? null,
    obstacle: Boolean(data.obstacle),
    speed: data.speed ?? null,
    mode: data.mode ?? 'MANUAL',
    state: data.state ?? 'STOPPED',
  };
}

