import { defineConfig } from 'vite';
export default defineConfig({ base: './', build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 }, test: { include: ['test/**/*.test.ts'] } } as any);
