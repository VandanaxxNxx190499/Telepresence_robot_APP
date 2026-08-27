import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/signaling-health': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/signaling-health/, '/health'),
      },
      '/api/robot': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/api/telemetry': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/api/robot-health': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/api/vision': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
      },
    },
  },
});
