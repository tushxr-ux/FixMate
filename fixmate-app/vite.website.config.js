import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const websiteRoot = fileURLToPath(new URL('../fixmate-website', import.meta.url));

export default defineConfig({
  root: websiteRoot,
  plugins: [react()],
  publicDir: '../fixmate-app/public',
  server: {
    port: 5174,
    strictPort: true,
    fs: {
      allow: ['..'],
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
