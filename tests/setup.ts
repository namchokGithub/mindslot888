import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { configure } from '@testing-library/react';

// Pages load lazily, and a CI runner can need more than the default 1 second
configure({ asyncUtilTimeout: 10_000 });

// jsdom has no ResizeObserver, and the Radix checkbox needs one
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
