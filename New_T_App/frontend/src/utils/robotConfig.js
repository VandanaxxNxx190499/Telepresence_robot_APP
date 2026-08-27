/**
 * ESP8266 address — saved in browser or set via VITE_ROBOT_API_URL at build time.
 */

const STORAGE_KEY = 'telepresence_esp_ip';

export function getSavedEspIp() {
  try {
    return localStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveEspIp(ip) {
  const trimmed = (ip || '').trim();
  try {
    if (trimmed) localStorage.setItem(STORAGE_KEY, trimmed);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private browsing */
  }
  return trimmed;
}

/** Base path for robot API (always via laptop proxy unless VITE_ROBOT_API_URL is set) */
export function getRobotBaseUrl() {
  const fromEnv = import.meta.env.VITE_ROBOT_API_URL;
  if (fromEnv && fromEnv !== '/api/robot') return fromEnv.replace(/\/$/, '');
  return '/api/robot';
}

/** Append ?host= to proxy requests when user saved an ESP IP */
export function buildRobotUrl(path) {
  const base = getRobotBaseUrl();
  if (base !== '/api/robot') return `${base}${path}`;

  const ip = getSavedEspIp().trim();
  const [pathOnly, pathQuery] = path.split('?');
  const params = new URLSearchParams(pathQuery || '');

  if (ip) {
    const host = ip.replace(/^https?:\/\//, '').replace(/\/$/, '');
    params.set('host', host);
  }

  const qs = params.toString();
  return qs ? `${base}${pathOnly}?${qs}` : `${base}${pathOnly}`;
}

export function getRobotDisplayTarget() {
  const fromEnv = import.meta.env.VITE_ROBOT_API_URL;
  if (fromEnv && fromEnv !== '/api/robot') return fromEnv;

  const ip = getSavedEspIp();
  if (ip) return ip.startsWith('http') ? ip : `http://${ip}`;

  return '192.168.1.12 (default — set your ESP IP below)';
}
