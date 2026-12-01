// Post-build: move rehype-mermaid's inline SVG data URIs out of the HTML
// into content-hashed files under /diagrams/. Keeps article pages small
// enough for agents to fetch whole (inline data URIs pushed the harness
// survey past fetch size limits), lets browsers download only the matching
// color-scheme variant, and makes each diagram's SVG a cacheable,
// machine-readable file of its own.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const DIST = 'dist';
const OUT = join(DIST, 'diagrams');

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

let refs = 0;
let pages = 0;
const written = new Set();

for (const file of walk(DIST).filter((p) => p.endsWith('.html'))) {
  const html = readFileSync(file, 'utf-8');
  if (!html.includes('data:image/svg+xml')) continue;
  mkdirSync(OUT, { recursive: true });
  // Attribute values are double-quoted; the URI itself may contain single
  // quotes (mini-svg-data-uri keeps them literal).
  const rewritten = html.replace(/data:image\/svg\+xml,[^"]+/g, (uri) => {
    // The attribute value is HTML-escaped by the serializer; undo that
    // before percent-decoding.
    const unescaped = uri
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
    const svg = decodeURIComponent(unescaped.slice('data:image/svg+xml,'.length));
    const name = `${createHash('sha256').update(svg).digest('hex').slice(0, 12)}.svg`;
    if (!written.has(name)) {
      writeFileSync(join(OUT, name), svg);
      written.add(name);
    }
    refs++;
    return `/diagrams/${name}`;
  });
  writeFileSync(file, rewritten);
  pages++;
}

console.log(`diagrams: ${refs} inline SVG(s) → ${written.size} file(s) across ${pages} page(s)`);
