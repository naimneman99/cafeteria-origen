import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup-env.ts'],
    include: [
      'tests/graphql-*.test.ts',
      'tests/front-*.test.ts',
      'tests/unit/*.test.ts',
    ],
    fileParallelism: false,
    testTimeout: 20000,
  },
});
