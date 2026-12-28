import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// The question generators live outside this folder, in tools/generate, and are
// imported directly so that items are generated live in the browser rather than
// shipped as a frozen pool. That is what keeps every test genuinely new.
const repoRoot = path.resolve(__dirname, '..');

/**
 * GitHub Pages serves a project site from a subpath, not the domain root, so a
 * build destined for it needs its asset URLs prefixed with the repository name.
 * Left at the default "/" the page loads and then asks for /assets/... at the
 * root, gets a 404 and shows a blank screen.
 *
 * `npm run build:pages` selects it with Vite's own --mode, which needs no extra
 * dependency and behaves the same in PowerShell and in a POSIX shell, unlike an
 * inline environment variable.
 */
export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/gre-mock-platform/' : '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@gen': path.join(repoRoot, 'tools/generate'),
      '@content': path.join(repoRoot, 'content/generated'),
    },
  },
  server: {
    fs: { allow: [repoRoot] },
  },
}));
