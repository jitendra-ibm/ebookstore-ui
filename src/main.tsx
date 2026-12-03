import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';

async function enableMocking(): Promise<void> {
  // Opt-in, development only. The condition is a build-time constant, so the mock layer
  // (handlers, fixtures, service worker) is removed from production bundles.
  if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS === 'true') {
    const { worker } = await import('@/mocks/browser');
    const { persistMockStore } = await import('@/mocks/persist');
    persistMockStore(); // keep wishlist, writers, orders and sign-in across a page reload
    await worker.start({ onUnhandledFrame: 'bypass' });
  }
}

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element not found');
}

void enableMocking().then(() => {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
