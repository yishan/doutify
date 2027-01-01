import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@doutify/design-tokens/tokens.css': resolve(
        __dirname,
        '../../packages/design-tokens/tokens.css'
      ),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
