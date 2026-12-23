import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  // GitHub Pages serves the repo under /ronsole/. With a real domain, change `site` and delete `base`.
  site: 'https://ne-tyr0.github.io',
  base: '/ronsole',
  integrations: [react()],
});
