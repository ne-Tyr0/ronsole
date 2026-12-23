import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  // Set `site` to the real domain before launch so share links are absolute.
  integrations: [react()],
});
