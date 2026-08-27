/**
 * Append-only telemetry log on laptop (JSONL).
 * Stores ESP /status snapshots proxied through the backend.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../data');
const LOG_FILE = path.join(DATA_DIR, 'telemetry.jsonl');
const MAX_LINES = 10000;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function trimLogIfNeeded() {
  if (!fs.existsSync(LOG_FILE)) return;
  const lines = fs.readFileSync(LOG_FILE, 'utf8').split('\n').filter(Boolean);
  if (lines.length <= MAX_LINES) return;
  const trimmed = lines.slice(lines.length - MAX_LINES);
  fs.writeFileSync(LOG_FILE, `${trimmed.join('\n')}\n`);
}

/**
 * @param {Record<string, unknown>} payload
 */
export function appendTelemetry(payload) {
  ensureDataDir();
  const entry = {
    ts: Date.now(),
    ...payload,
  };
  fs.appendFileSync(LOG_FILE, `${JSON.stringify(entry)}\n`);
  trimLogIfNeeded();
}

/**
 * @param {number} limit
 * @returns {object[]}
 */
export function readRecentTelemetry(limit = 100) {
  if (!fs.existsSync(LOG_FILE)) return [];
  const lines = fs.readFileSync(LOG_FILE, 'utf8').split('\n').filter(Boolean);
  return lines
    .slice(-limit)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .reverse();
}

export function getTelemetryStats() {
  if (!fs.existsSync(LOG_FILE)) {
    return { entries: 0, lastTs: null };
  }
  const lines = fs.readFileSync(LOG_FILE, 'utf8').split('\n').filter(Boolean);
  let lastTs = null;
  if (lines.length > 0) {
    try {
      lastTs = JSON.parse(lines[lines.length - 1]).ts ?? null;
    } catch {
      /* ignore */
    }
  }
  return { entries: lines.length, lastTs };
}
