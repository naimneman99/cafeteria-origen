import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup-env.ts'],
    include: ['tests/seguridad-*.test.ts'],
    fileParallelism: false,
    testTimeout: 25000,
  },
});
