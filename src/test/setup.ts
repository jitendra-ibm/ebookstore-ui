import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetStore } from '@/mocks/store';
import { server } from '@/mocks/server';

// Lazy route modules are transformed on first import, which is slow when test files run in parallel.
configure({ asyncUtilTimeout: 10_000 });

// Any request without a handler fails the test instead of silently reaching the network.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));

afterEach(() => {
  server.resetHandlers();
  resetStore();
});

afterAll(() => server.close());
