/**
 * Socket.IO client — dev uses :3001; production build can use same origin as UI (SERVE_STATIC).
 */

import { io } from 'socket.io-client';

function resolveSignalingUrl() {
  if (import.meta.env.VITE_SIGNALING_URL) {
    return import.meta.env.VITE_SIGNALING_URL;
  }
  if (import.meta.env.PROD && typeof window !== 'undefined') {
    return window.location.origin;
  }
  return 'http://localhost:3001';
}

export const SIGNALING_URL = resolveSignalingUrl();

export function createSignalingSocket() {
  return io(SIGNALING_URL, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });
}
