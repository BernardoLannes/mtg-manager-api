import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.spec.ts'],
    env: {
      NODE_ENV: 'test',
      USE_PRISMA: 'false',
      JWT_SECRET: 'test-jwt-access-secret-key-at-least-16-chars',
      JWT_REFRESH_SECRET: 'test-jwt-refresh-secret-key-at-least-16-chars',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['src/main/server.ts', 'src/**/*.interface.ts'],
    },
  },
  resolve: {
    alias: {
      '@domain': path.resolve(import.meta.dirname, 'src/domain'),
      '@application': path.resolve(import.meta.dirname, 'src/application'),
      '@infrastructure': path.resolve(import.meta.dirname, 'src/infrastructure'),
      '@main': path.resolve(import.meta.dirname, 'src/main'),
    },
  },
});
