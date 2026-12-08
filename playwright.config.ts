import { defineConfig, devices } from '@playwright/test';
import { BASE_PATH } from './tests/e2e/base-path';

/**
 * All e2e tests run against the production build served under the GitHub Pages
 * sub-path (https://chaosfx.github.io/taxes-please/), so every test also checks
 * that fonts, audio and the bundled JSON are found there (SPEC 11).
 *
 * Browsers: Chromium (Chrome, Edge), Firefox and WebKit (Safari). WebKit does not
 * install on every Linux (e.g. Fedora); locally use `npm run test:e2e:local`, the
 * CI runs all three. Screenshots are taken with Chromium only.
 */

const viewport = { width: 1440, height: 900 };

/** Screenshots (SPEC 10) only on request: `npm run screenshots` sets SCREENSHOTS=1. */
const screenshots = !!process.env.SCREENSHOTS;
/** A push to main may retry once; a pull request fails at once (Auftrag 11: fail fast). */
const retryOnMain = !!process.env.CI && process.env.GITHUB_EVENT_NAME === 'push';

export default defineConfig({
  testDir: 'tests/e2e',
  // Fail fast: a short test hangs at most 30 s, a single step at most 10 s.
  timeout: 30_000,
  expect: { timeout: 5_000 },
  // A broken content breaks many tests at once: stop after a few (the report names them).
  maxFailures: process.env.CI ? 5 : 0,
  retries: retryOnMain ? 1 : 0,
  // Trace of a failing test lands in test-results/ and is uploaded by the CI on failure.
  use: { baseURL: `http://localhost:4173${BASE_PATH}`, viewport, trace: 'retain-on-failure', actionTimeout: 10_000 },
  testIgnore: screenshots ? undefined : /screenshots\.spec\.ts/,
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport }, testIgnore: /screenshots\.spec\.ts/ },
    // WebKit paints without GPU on Linux and at times stops painting on CI runners,
    // so it runs only the smoke set (tests tagged @smoke). A hang fails after two
    // minutes and is not retried.
    { name: 'webkit', grep: /@smoke/, timeout: 60_000, retries: 0, use: { ...devices['Desktop Safari'], viewport } },
  ],
  webServer: {
    // Built with the fixture content (tests/fixtures/README.md), apart from the real build in dist.
    command: `CONTENT_DIR=./tests/fixtures/content npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 4173 --strictPort --base ${BASE_PATH}`,
    url: `http://localhost:4173${BASE_PATH}`,
    reuseExistingServer: true,
  },
});
