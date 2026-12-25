import { execFileSync } from 'node:child_process';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// BASE_PATH lets a GitHub Pages build live under /<repo>/ (spec §8: hosting open).
const base = process.env['BASE_PATH'] ?? '/';

// The version on the Data tab: commit and its time. Vite gives the app every
// variable that starts with VITE_. Without git the app says "development".
try {
  process.env['VITE_VERSION'] ??= execFileSync('git', ['log', '-1', '--format=%h %ct'], { encoding: 'utf8' }).trim();
} catch {
  // No git here.
}

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // Updates are applied on next load; nothing is cached but the app shell.
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Personal Optimization Engine',
        short_name: 'Optimizer',
        description: 'Local-first energy, circadian, strength and nutrition model.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#14213d',
        theme_color: '#14213d',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // wasm: the barcode decoder, so scanning works offline (M3d plan §6).
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,wasm}'],
        // Health data lives in IndexedDB, never in the HTTP cache.
        runtimeCaching: [],
      },
    }),
  ],
});
