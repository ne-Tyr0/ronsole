import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import squeeze from './tools/squeeze.mjs';

export default defineConfig({
  // GitHub Pages serves the repo under /ronsole/. With a real domain, change `site` and delete `base`.
  site: 'https://ne-tyr0.github.io',
  base: '/ronsole',
  integrations: [react(), squeeze()],
  // The styles are small, and inside the page the first paint waits for nothing else
  build: { inlineStylesheets: 'always' },
});
