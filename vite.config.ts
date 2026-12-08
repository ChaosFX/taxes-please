import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

/**
 * @content points at content/; the e2e build sets CONTENT_DIR to the frozen copy in
 * tests/fixtures/content (tests/fixtures/README.md) and builds into dist-e2e.
 */
const contentDir = fileURLToPath(new URL(process.env.CONTENT_DIR ?? './content', import.meta.url));

export default defineConfig({
  base: './',
  resolve: { alias: { '@content': contentDir } },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
