// Informational build report: approximate token cost of each representation
// of every published article. Approximation is chars/4 — a deliberate rough
// cut, labeled as such; swap in a real tokenizer if a decision ever hinges
// on it. Measure, don't assume (docs/plan.md).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const CONTENT = 'src/content/writing';

const approxTokens = (text) => Math.round(text.length / 4);

const rows = [];
for (const name of readdirSync(CONTENT).filter((n) => n.endsWith('.md'))) {
  const slug = name.replace(/\.md$/, '');
  const htmlPath = join(DIST, 'writing', slug, 'index.html');
  if (!existsSync(htmlPath)) continue; // draft
  const html = readFileSync(htmlPath, 'utf-8');
  const md = readFileSync(join(DIST, 'writing', `${slug}.md`), 'utf-8');
  const htmlAsText = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  rows.push({
    article: slug,
    'html ~tokens': approxTokens(html),
    'html-extracted ~tokens': approxTokens(htmlAsText),
    'md ~tokens': approxTokens(md),
    'md saving vs html': `${(100 - (approxTokens(md) / approxTokens(html)) * 100).toFixed(0)}%`,
  });
}

console.log('Token report (approximate: chars/4)');
console.table(rows);
