import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@doutify/core': resolve(__dirname, '../../packages/core/src/index.ts'),
      '@doutify/design-tokens/tokens.css': resolve(
        __dirname,
        '../../packages/design-tokens/tokens.css'
      ),
      '@doutify/design-tokens': resolve(__dirname, '../../packages/design-tokens/index.ts'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        background: resolve(__dirname, 'background.js'),
        content: resolve(__dirname, 'src/content.ts'),
        injector: resolve(__dirname, 'src/injector.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
    outDir: 'dist',
    emptyOutDir: true,
  },
});
