import { defineConfig } from 'vitest/config';

// Optional server tests (M3s plan §8): the pinned PocketBase with
// server/pb_migrations, downloaded on first use. Not part of `npm run test`
// or the done-check. Run with `npm run test:server`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['server/test/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 180_000,
  },
});
