import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// GitHub Pages で https://<user>.github.io/hello-turfjs/ に配信するための base。
// ローカル開発時は '/' を使う。
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/hello-turfjs/' : '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 5173,
  },
}));
