import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      // Domain tests may import a slice's index; the server-only guard is irrelevant in unit tests.
      'server-only': path.resolve(import.meta.dirname, 'src/test/empty.ts'),
    },
  },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
