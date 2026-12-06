import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// BASE_PATH lets a GitHub Pages build live under /<repo>/ (spec §8: hosting open).
export default defineConfig({
  base: process.env['BASE_PATH'] ?? '/',
  plugins: [react()],
});
