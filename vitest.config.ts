import path from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      'virtual:pwa-register': path.resolve(import.meta.dirname, './tests/mocks/pwa-register.ts'),
    },
  },
  test: {
    globals: false,
    environment: 'jsdom',
    testTimeout: 15_000,
    setupFiles: ['./tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    benchmark: {
      include: ['src/**/*.bench.ts', 'tests/**/*.bench.ts'],
    },
  },
});
