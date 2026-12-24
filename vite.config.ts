import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { defineConfig, runnerImport } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'prerender', // puts the finished page into dist/index.html, so it reads without JavaScript
      apply: 'build',
      async transformIndexHtml(html) {
        const { module } = await runnerImport<typeof import('./src/App')>('./src/App.tsx');
        return html.replace('<div id="root"></div>', () => `<div id="root">${renderToString(createElement(module.default))}</div>`);
      },
    },
  ],
  server: {
    port: 3000,
    host: true,
  },
});
