/// <reference types="vitest/config" />
import { rmSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * Security headers for the production build. The same values must be set on the real host (CDN, nginx, ...).
 * - script-src 'self': no inline or remote scripts, so an injected script cannot run.
 * - style-src 'unsafe-inline': Emotion (MUI) injects <style> tags at run time. A nonce would remove this.
 * - img-src data: https:: book covers and author photos come from the API (https), mock ones are data: URIs.
 * - connect-src: this origin plus the configured API origin only.
 */
function securityHeaders(apiBaseUrl: string): Record<string, string> {
  let apiOrigin = '';
  try {
    apiOrigin = new URL(apiBaseUrl).origin; // a relative base such as /api/v1 throws: same origin is enough
  } catch {
    // same-origin API
  }
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    `connect-src 'self' ${apiOrigin}`.trim(),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
  return {
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    // Only meaningful over HTTPS (ignored on http://127.0.0.1); the real host must serve TLS.
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  };
}

// The MSW service worker lives in public/ for local development only; never ship it.
function excludeMockServiceWorker(): Plugin {
  return {
    name: 'exclude-mock-service-worker',
    apply: 'build',
    closeBundle() {
      rmSync(fileURLToPath(new URL('./dist/mockServiceWorker.js', import.meta.url)), {
        force: true,
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), excludeMockServiceWorker()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        // Keep vendor code in separate, long-cacheable chunks so the app entry stays small.
        codeSplitting: {
          groups: [
            { name: 'vendor-mui', test: /node_modules[\\/](@mui|@emotion)[\\/]/, priority: 30 },
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
              priority: 20,
            },
            { name: 'vendor', test: /node_modules[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
  server: { host: '127.0.0.1', port: 5173 },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    headers: securityHeaders(loadEnv(mode, process.cwd(), 'VITE_').VITE_API_BASE_URL ?? ''),
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // Flows that sign in and lazy-load several routes need more than the 5 s default on a loaded machine.
    testTimeout: 15_000,
    // Node's fetch needs an absolute URL; MSW intercepts this loopback address, nothing is sent.
    env: { VITE_API_BASE_URL: 'http://127.0.0.1:8080/api/v1' },
  },
}));
