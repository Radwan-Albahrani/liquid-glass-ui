import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import stylex from '@stylexjs/unplugin';
import type { PluginOption } from 'vite';

// Vitest needs the Rollup variant: the Vite one starts a CSS timer that keeps Vitest from exiting.
const stylexPlugin = (process.env.VITEST ? stylex.rollup() : stylex.vite()) as PluginOption;
// Vite's default target rewrites light-dark() into a fallback that ignores the theme switch.
const TARGETS = ['chrome123', 'edge123', 'firefox120', 'safari17.5', 'ios17.5'];

export default defineConfig({
  // GitHub Pages serves the site under /liquid-glass-ui/; the Pages workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? '/',
  plugins: [stylexPlugin, react()],
  build: {
    outDir: 'dist',
    target: TARGETS,
    cssTarget: TARGETS,
    rolldownOptions: { input: { index: 'index.html', harness: 'harness.html', demo: 'demo.html' } },
  },
  server: { port: 4320 },
  preview: { port: 4320 },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
