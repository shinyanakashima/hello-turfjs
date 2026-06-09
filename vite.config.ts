import { defineConfig } from 'vite';

// GitHub Pages で https://<user>.github.io/hello-turfjs/ に配信するための base。
// ローカル開発時は '/' を使う。
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/hello-turfjs/' : '/',
  server: {
    host: true,
    port: 5173,
  },
}));
