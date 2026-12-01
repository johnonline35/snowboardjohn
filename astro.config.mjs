// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import remarkDirective from 'remark-directive';
import rehypeMermaid from 'rehype-mermaid';
import remarkSiteDirectives from './src/lib/remark-site-directives.mjs';
import rehypeCharts from './src/lib/rehype-charts.mjs';
import rehypeDiagramAlt from './src/lib/rehype-diagram-alt.mjs';

// Muted, high-contrast syntax palettes in the site's own colors:
// alpine green for keywords/tags, rust for strings, slate blue for
// functions and attributes. One theme per appearance mode.
/**
 * @param {string} name
 * @param {{ fg: string, comment: string, green: string, rust: string, slate: string }} c
 * @returns {import('shiki').ThemeRegistrationRaw}
 */
const syntaxTheme = (name, { fg, comment, green, rust, slate }) => ({
  name,
  type: name.endsWith('dark') ? 'dark' : 'light',
  colors: {},
  settings: [],
  tokenColors: [
    { settings: { foreground: fg } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: comment, fontStyle: 'italic' } },
    { scope: ['string', 'string.quoted', 'markup.quote'], settings: { foreground: rust } },
    { scope: ['constant.numeric', 'constant.language', 'constant.character'], settings: { foreground: rust } },
    { scope: ['keyword', 'storage.type', 'storage.modifier', 'keyword.operator'], settings: { foreground: green } },
    { scope: ['entity.name.tag', 'markup.heading', 'punctuation.definition.heading'], settings: { foreground: green } },
    { scope: ['entity.name.function', 'support.function', 'entity.other.attribute-name'], settings: { foreground: slate } },
    { scope: ['variable', 'variable.parameter'], settings: { foreground: fg } },
    { scope: ['punctuation', 'meta.brace'], settings: { foreground: comment } },
  ],
});

const paperLight = syntaxTheme('paper-light', {
  fg: '#3b3d37',
  comment: '#8b8a81',
  green: '#44604f',
  rust: '#a2492c',
  slate: '#4d6474',
});

const paperDark = syntaxTheme('paper-dark', {
  fg: '#d6d4ca',
  comment: '#84847b',
  green: '#86a893',
  rust: '#d07a53',
  slate: '#8ba3b6',
});

// Mermaid diagrams render to static SVG at build time (no client JS), one
// variant per appearance mode, in the site's paper/charcoal palette. The
// renderer needs a Playwright Chromium, but only when an article actually
// contains a ```mermaid fence — diagram-free builds never launch a browser.
/** @param {Record<string, string>} variables */
const mermaidTheme = (variables) => ({
  theme: 'base',
  // Default label wrapping (200px) squeezes node headings onto two lines;
  // let labels run to the article measure before wrapping.
  flowchart: { wrappingWidth: 420 },
  themeVariables: {
    fontFamily: 'ui-sans-serif, system-ui, sans-serif',
    fontSize: '14px',
    ...variables,
  },
});

const mermaidLight = mermaidTheme({
  background: '#f5f4ef',
  primaryColor: '#e9e7dc',
  primaryTextColor: '#252822',
  primaryBorderColor: '#8b8a81',
  lineColor: '#5a5c55',
  secondaryColor: '#dfe5df',
  tertiaryColor: '#f0eee6',
});

const mermaidDark = mermaidTheme({
  background: '#252822',
  primaryColor: '#32352e',
  primaryTextColor: '#d6d4ca',
  primaryBorderColor: '#84847b',
  lineColor: '#9a9890',
  secondaryColor: '#38413b',
  tertiaryColor: '#2c2f29',
});

export default defineConfig({
  site: 'https://snowboardjohn.dev',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    remarkPlugins: [remarkDirective, remarkSiteDirectives],
    // Shiki must leave mermaid and chart fences alone so the build-time
    // renderers can transform them.
    syntaxHighlight: { type: 'shiki', excludeLangs: ['mermaid', 'chart'] },
    rehypePlugins: [
      [rehypeMermaid, { strategy: 'img-svg', mermaidConfig: mermaidLight, dark: mermaidDark }],
      rehypeCharts,
      rehypeDiagramAlt,
    ],
    shikiConfig: {
      themes: { light: paperLight, dark: paperDark },
    },
  },
});
