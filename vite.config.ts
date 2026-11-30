import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  const host = process.env.HOST || env.HOST || '127.0.0.1';
  const port = parseInt(process.env.PORT || env.PORT || '5173', 10);

  // In production builds, default to empty string so that client code doesn't bundle a hardcoded localhost fallback.
  // In development, default to 'http://127.0.0.1:8000'.
  const rawApiBaseUrl = (
    process.env.VITE_API_BASE_URL ||
    env.VITE_API_BASE_URL ||
    process.env.API_BASE_URL ||
    env.API_BASE_URL ||
    process.env.REACT_APP_API_BASE_URL ||
    env.REACT_APP_API_BASE_URL ||
    (mode === 'production' ? '' : 'http://127.0.0.1:8000')
  );
  const apiBaseUrl = rawApiBaseUrl ? rawApiBaseUrl.replace(/\/+$/, '') : '';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      host,
      port,
      strictPort: true,
      proxy: {
        '/api': {
          target: apiBaseUrl || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
        '/health': {
          target: apiBaseUrl || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
    },
    preview: {
      host,
      port,
      strictPort: true,
      proxy: {
        '/api': {
          target: apiBaseUrl || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
        '/health': {
          target: apiBaseUrl || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
    },
    define: {
      __API_BASE_URL__: JSON.stringify(apiBaseUrl),
    },
  };
});
