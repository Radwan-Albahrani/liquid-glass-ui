import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import stylex from '@stylexjs/unplugin';
import type { PluginOption } from 'vite';

const TARGETS = ['chrome123', 'edge123', 'firefox120', 'safari17.5', 'ios17.5'];

// One file for a phone: the demo app with every asset inlined (scripts/inline-demo.ts folds the rest in).
export default defineConfig({
  plugins: [stylex.vite() as PluginOption, react()],
  build: {
    outDir: 'dist-demo',
    target: TARGETS,
    cssTarget: TARGETS,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    modulePreload: false,
    rolldownOptions: { input: 'demo.html', output: { inlineDynamicImports: true } },
  },
});
