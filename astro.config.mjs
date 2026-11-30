// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import remarkDirective from 'remark-directive';
import remarkSiteDirectives from './src/lib/remark-site-directives.mjs';

export default defineConfig({
  site: 'https://snowboardjohn.dev',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    remarkPlugins: [remarkDirective, remarkSiteDirectives],
    shikiConfig: {
      themes: { light: 'everforest-light', dark: 'everforest-dark' },
    },
  },
});
