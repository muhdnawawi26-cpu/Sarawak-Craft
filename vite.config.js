import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The storefront lives in web/. The src/ folder at the root is the Cloudflare Worker backend.
export default defineConfig({
  root: 'web',
  plugins: [react(), tailwindcss()],
  build: { outDir: '../dist', emptyOutDir: true },
  // While developing, API calls go to the Worker started with `npm run api`.
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
