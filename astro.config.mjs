// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://skywardmind58.github.io',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
    build: { chunkSizeWarningLimit: 700 }, // three.js is lazy-loaded on its own
  },
});
