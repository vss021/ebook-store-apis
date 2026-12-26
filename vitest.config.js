import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: './tests/globalSetup.js',
    setupFiles: './tests/setup.js',
    maxWorkers: 2,
    testTimeout: 20000,
    hookTimeout: 60000,
  },
});
