/**
 * WebRTC signaling server + optional static UI (SERVE_STATIC=true).
 */

import express from 'express';
import { createServer as createHttpServer } from 'http';
import { createServer as createHttpsServer } from 'https';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { proxyToRobot, getRobotBaseUrl, setRobotBaseUrl } from './robotProxy.js';
import { readRecentTelemetry, getTelemetryStats, appendTelemetry } from './telemetryStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const USE_HTTPS = process.env.USE_HTTPS === 'true';
const CERT_KEY = path.join(__dirname, '../certs/key.pem');
const CERT_FILE = path.join(__dirname, '../certs/cert.pem');
const httpsReady = USE_HTTPS && fs.existsSync(CERT_KEY) && fs.existsSync(CERT_FILE);
const SERVE_STATIC = process.env.SERVE_STATIC === 'true';
const distPath = path.join(__dirname, '../../frontend/dist');
const indexHtml = path.join(distPath, 'index.html');
const distReady = SERVE_STATIC && fs.existsSync(indexHtml);

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'telepresence-signaling',
    serveStatic: SERVE_STATIC,
    distReady,
    https: httpsReady,
    robotApi: getRobotBaseUrl(),
    timestamp: Date.now(),
  });
});

/** ESP8266 HTTP proxy — browser calls /api/robot/* on laptop, laptop forwards to ESP */
app.all('/api/robot/*', async (req, res) => {
  const robotPath = req.path.replace(/^\/api\/robot/, '') || '/';
  const queryParts = req.url.includes('?') ? req.url.split('?')[1].split('&') : [];
  const hostFromQuery = req.query.host;
  const filteredQuery = queryParts
    .filter((p) => !p.startsWith('host='))
    .join('&');

  try {
    const { data, contentType } = await proxyToRobot(robotPath, filteredQuery, hostFromQuery);
    if (contentType === 'application/json') {
      res.json(data);
    } else {
      res.type(contentType).send(data);
    }
  } catch (err) {
    res.status(502).json({ error: err.message || 'Robot unreachable' });
  }
});

app.get('/api/robot-config', (_req, res) => {
  res.json({ url: getRobotBaseUrl() });
});

app.post('/api/robot-config', (req, res) => {
  const url = setRobotBaseUrl(req.body?.url);
  res.json({ ok: true, url });
});

app.get('/api/robot-health', async (_req, res) => {
  try {
    const { data } = await proxyToRobot('/status');
    res.json({ ok: true, robot: getRobotBaseUrl(), status: data });
  } catch (err) {
    res.status(502).json({ ok: false, robot: getRobotBaseUrl(), error: err.message });
  }
});

app.get('/api/telemetry/recent', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  res.json({
    stats: getTelemetryStats(),
    entries: readRecentTelemetry(limit),
  });
});

app.post('/api/telemetry/log', (req, res) => {
  if (req.body && typeof req.body === 'object') {
    appendTelemetry({ source: 'client', ...req.body });
  }
  res.json({ ok: true });
});

/** Proxy to Python vision service (YOLOv8 + MediaPipe) */
const VISION_SERVICE = process.env.VISION_SERVICE_URL || 'http://127.0.0.1:5000';

async function proxyVision(path, { method = 'GET', body } = {}) {
  const url = `${VISION_SERVICE}${path}`;
  const opts = {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30000),
  };
  const res = await fetch(url, opts);
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  if (!res.ok) throw new Error(data.error || `Vision service ${res.status}`);
  return data;
}

app.get('/api/vision/health', async (_req, res) => {
  try {
    const data = await proxyVision('/health');
    res.json(data);
  } catch (err) {
    res.status(502).json({ ok: false, error: err.message });
  }
});

app.get('/api/vision/state', async (_req, res) => {
  try {
    const data = await proxyVision('/state');
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.post('/api/vision/mode', async (req, res) => {
  try {
    const data = await proxyVision('/mode', { method: 'POST', body: req.body });
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.post('/api/vision/ultrasonic', async (req, res) => {
  try {
    const data = await proxyVision('/ultrasonic', { method: 'POST', body: req.body });
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.post('/api/vision/analyze', async (req, res) => {
  try {
    const data = await proxyVision('/analyze', { method: 'POST', body: req.body });
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.post('/api/vision/slam', async (req, res) => {
  try {
    const data = await proxyVision('/slam', { method: 'POST', body: req.body });
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

if (SERVE_STATIC) {
  if (!distReady) {
    console.error(
      '[server] frontend/dist missing — run from project root: npm run build'
    );
    app.get('*', (_req, res) => {
      res.status(503).type('html').send(`
        <html><body style="font-family:sans-serif;padding:2rem;background:#1e5128;color:#fff">
          <h1>Frontend not built</h1>
          <p>From project folder <code>New_T_App</code> run:</p>
          <pre>npm run build</pre>
          <p>Then:</p>
          <pre>npm run start</pre>
          <p>Open: <a href="/" style="color:#ffd700">http://localhost:${PORT}/</a></p>
        </body></html>
      `);
    });
  } else {
    // Hash-router URLs — redirect plain paths users often type/bookmark
    app.get('/operator', (req, res) => {
      const q = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.redirect(302, `/#/operator${q}`);
    });
    app.get('/viewer', (req, res) => {
      const q = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.redirect(302, `/#/viewer${q}`);
    });

    app.use(express.static(distPath, { index: false }));
    app.get(/^(?!\/socket\.io).*/, (_req, res) => {
      res.sendFile(indexHtml);
    });
    console.log(`[server] serving UI from ${distPath}`);
  }
}

const httpServer = httpsReady
  ? createHttpsServer(
      { key: fs.readFileSync(CERT_KEY), cert: fs.readFileSync(CERT_FILE) },
      app
    )
  : createHttpServer(app);

if (USE_HTTPS && !httpsReady) {
  console.error('[server] USE_HTTPS=true but certs missing. Run: npm run certs');
}

const io = new Server(httpServer, {
  cors: { origin: true, methods: ['GET', 'POST'] },
  pingTimeout: 60000,
});

/** @type {Map<string, { operator?: string, viewer?: string }>} */
const rooms = new Map();

function getRoom(roomId) {
  if (!rooms.has(roomId)) rooms.set(roomId, {});
  return rooms.get(roomId);
}

function roomPeerCount(room) {
  return (room.operator ? 1 : 0) + (room.viewer ? 1 : 0);
}

function emitRoomStatus(roomId) {
  const room = getRoom(roomId);
  io.to(roomId).emit('room-status', {
    roomId,
    operatorConnected: Boolean(room.operator),
    viewerConnected: Boolean(room.viewer),
    peerCount: roomPeerCount(room),
  });
}

function relayToPeer(socket, event, payload) {
  const { roomId, role } = socket.data;
  if (!roomId || !role) return;

  const room = getRoom(roomId);
  const targetId = role === 'operator' ? room.viewer : room.operator;
  if (targetId) {
    io.to(targetId).emit(event, { ...payload, from: role });
  }
}

io.on('connection', (socket) => {
  console.log(`[signaling] connected ${socket.id}`);

  socket.on('join-room', ({ roomId, role }) => {
    if (!roomId || !['operator', 'viewer'].includes(role)) {
      socket.emit('error', { message: 'Invalid roomId or role' });
      return;
    }

    const room = getRoom(roomId);
    const slotKey = role;

    if (room[slotKey] && room[slotKey] !== socket.id) {
      socket.emit('error', { message: `${role} already connected to this room` });
      return;
    }

    socket.join(roomId);
    socket.data.roomId = roomId;
    socket.data.role = role;
    room[slotKey] = socket.id;

    socket.emit('joined', { roomId, role, socketId: socket.id });
    emitRoomStatus(roomId);

    const peerRole = role === 'operator' ? 'viewer' : 'operator';
    const peerId = room[peerRole];
    if (peerId) {
      io.to(peerId).emit('peer-joined', { role });
      io.to(socket.id).emit('peer-joined', { role: peerRole });
    }
  });

  socket.on('offer', (payload) => relayToPeer(socket, 'offer', payload));
  socket.on('answer', (payload) => relayToPeer(socket, 'answer', payload));
  socket.on('ice-candidate', (payload) => relayToPeer(socket, 'ice-candidate', payload));

  socket.on('disconnect', () => {
    const { roomId, role } = socket.data;
    if (!roomId) return;

    const room = rooms.get(roomId);
    if (room && room[role] === socket.id) {
      const peerRole = role === 'operator' ? 'viewer' : 'operator';
      const peerId = room[peerRole];
      delete room[role];
      if (peerId) io.to(peerId).emit('peer-left', { role });
      emitRoomStatus(roomId);
      if (!room.operator && !room.viewer) rooms.delete(roomId);
    }
    console.log(`[signaling] disconnected ${socket.id}`);
  });
});

httpServer.listen(PORT, () => {
  const proto = httpsReady ? 'https' : 'http';
  console.log(`[signaling] ${proto}://localhost:${PORT}`);
  if (!httpsReady) {
    console.log('[mode] HTTP only (default) — use npm run start, not start:https');
  }
  if (SERVE_STATIC && distReady) {
    console.log(`[ui] laptop   → ${proto}://localhost:${PORT}/#/operator?room=robot-1`);
    console.log(`[ui] phone    → ${proto}://<LAPTOP_IP>:${PORT}/#/viewer?room=robot-1`);
    if (!httpsReady) {
      console.log('[ui] tip: phone camera on LAN may need HTTPS — optional: npm run start:https');
    }
  } else if (SERVE_STATIC) {
    console.log('[ui] NOT served — run: npm run build');
  } else {
    console.log('[ui] use Vite: npm run dev --prefix frontend (port 5173)');
  }
});
