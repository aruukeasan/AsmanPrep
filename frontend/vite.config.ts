import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss()],
    server: {
      // Pass /api/... on to the local Django server, so the website and the server share one
      // address (like on Vercel). Change the port in .env.local: API_PROXY_TARGET=http://localhost:8001
      proxy: { '/api': { target: env.API_PROXY_TARGET || 'http://localhost:8000' } },
    },
  };
});
