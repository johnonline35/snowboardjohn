// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import remarkDirective from 'remark-directive';
import remarkSiteDirectives from './src/lib/remark-site-directives.mjs';

export default defineConfig({
  site: 'https://snowboardjohn.dev',
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    remarkPlugins: [remarkDirective, remarkSiteDirectives],
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
