import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// The question generators live outside this folder, in tools/generate, and are
// imported directly so that items are generated live in the browser rather than
// shipped as a frozen pool. That is what keeps every test genuinely new.
const repoRoot = path.resolve(__dirname, '..');

export default defineConfig({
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
});
