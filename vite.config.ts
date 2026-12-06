import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/coral-cryobank-gene-flow/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
