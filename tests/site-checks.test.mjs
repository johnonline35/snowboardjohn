// Agent-readiness and site-invariant checks, run against the built output.
// `npm run build` must run first; CI does this, locally run `npm run verify`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { XMLValidator } from 'fast-xml-parser';

const DIST = 'dist';
const CONTENT = 'src/content/writing';
const PAGE_WEIGHT_BUDGET = 100 * 1024; // gzipped bytes, excluding media
const EQUIVALENCE_THRESHOLD = 0.9; // fraction of .md shingles present in HTML

assert.ok(existsSync(DIST), 'dist/ missing — run `npm run build` first');

// ---------------------------------------------------------------- helpers

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

const articles = readdirSync(CONTENT)
  .filter((name) => name.endsWith('.md'))
  .map((name) => {
    const source = readFileSync(join(CONTENT, name), 'utf-8');
    const slug = name.replace(/\.md$/, '');
    const published = /^status:\s*published\s*$/m.test(source);
    return { slug, source, published };
  });

const htmlFiles = walk(DIST).filter((path) => path.endsWith('.html'));

// Normalize prose so the .md source and rendered HTML text can be compared:
// strip markup syntax on the .md side, tags/entities on the HTML side, and
// typographic transforms (smart quotes, dashes) on both.
function normalizeTypography(text) {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/\s+/g, ' ')
    // Tag-stripping detaches punctuation from inline code ("writing/ .");
    // rejoin it on both sides so the comparison is markup-independent.
    .replace(/\s+([.,:;!?])/g, '$1')
    .toLowerCase()
    .trim();
}

function markdownText(source) {
  const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');
  return normalizeTypography(
    body
      // Mermaid and chart fences render as SVG in HTML, so their source text
      // is not expected there — drop the whole block, like an image.
      .replace(/^```(?:mermaid|chart)[^\n]*\n[\s\S]*?\n```[ \t]*$/gm, ' ')
      .replace(/^```[^\n]*$/gm, ' ') // code fence markers (content kept)
      .replace(/^:::.*$/gm, ' ') // directive markers (children kept)
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // links → text
      .replace(/^#{1,6}\s+/gm, '') // heading markers
      .replace(/^\s*[-*]\s+/gm, '') // list markers
      .replace(/^\s*>\s?/gm, '') // blockquote markers
      .replace(/\|/g, ' ') // table pipes
      .replace(/^[\s:|-]+$/gm, ' ') // table separator rows
      .replace(/[`*_]/g, ''), // inline emphasis/code markers
  );
}

function htmlText(html) {
  return normalizeTypography(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'"),
  );
}

function shingles(text, size = 5) {
  const words = text.split(' ').filter(Boolean);
  const result = [];
  for (let i = 0; i + size <= words.length; i++) {
    result.push(words.slice(i, i + size).join(' '));
  }
  return result;
}

// ------------------------------------------------------------------ tests

test('no client JavaScript anywhere in dist', () => {
  const js = walk(DIST).filter((path) => path.endsWith('.js'));
  assert.deepEqual(js, [], `unexpected JS shipped: ${js.join(', ')}`);
  // Script files are not the only vector: inline <script> tags count too.
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf-8');
    assert.ok(!/<script\b/i.test(html), `${file}: inline <script> shipped`);
  }
});

test('published articles emit every representation', () => {
  for (const { slug, published } of articles.filter((a) => a.published)) {
    assert.ok(
      existsSync(join(DIST, 'writing', slug, 'index.html')),
      `${slug}: HTML page missing`,
    );
    assert.ok(
      existsSync(join(DIST, 'writing', `${slug}.md`)),
      `${slug}: .md alternate missing`,
    );
  }
});

test('.md alternate is the source file, verbatim', () => {
  for (const { slug, source, published } of articles.filter((a) => a.published)) {
    const served = readFileSync(join(DIST, 'writing', `${slug}.md`), 'utf-8');
    assert.equal(served, source, `${slug}: served .md differs from source`);
  }
});

test('article HTML advertises its Markdown alternate', () => {
  for (const { slug, published } of articles.filter((a) => a.published)) {
    const html = readFileSync(join(DIST, 'writing', slug, 'index.html'), 'utf-8');
    assert.match(
      html,
      new RegExp(
        `<link[^>]+rel="alternate"[^>]+type="text/markdown"[^>]+/writing/${slug}\\.md`,
      ),
      `${slug}: alternate link tag missing`,
    );
  }
});

test('drafts are excluded from output and every index', () => {
  const llms = readFileSync(join(DIST, 'llms.txt'), 'utf-8');
  const rss = readFileSync(join(DIST, 'rss.xml'), 'utf-8');
  const sitemap = readFileSync(join(DIST, 'sitemap-0.xml'), 'utf-8');
  for (const { slug, published } of articles) {
    if (published) {
      assert.ok(llms.includes(`/writing/${slug}.md`), `${slug}: missing from llms.txt`);
      assert.ok(rss.includes(`/writing/${slug}/`), `${slug}: missing from rss.xml`);
      assert.ok(sitemap.includes(`/writing/${slug}/`), `${slug}: missing from sitemap`);
    } else {
      assert.ok(!existsSync(join(DIST, 'writing', slug)), `draft ${slug}: HTML emitted`);
      assert.ok(
        !existsSync(join(DIST, 'writing', `${slug}.md`)),
        `draft ${slug}: .md emitted`,
      );
      for (const [name, index] of [['llms.txt', llms], ['rss.xml', rss], ['sitemap', sitemap]]) {
        assert.ok(!index.includes(slug), `draft ${slug}: leaked into ${name}`);
      }
    }
  }
});

test('RSS and sitemap are valid XML', () => {
  for (const file of ['rss.xml', 'sitemap-index.xml', 'sitemap-0.xml']) {
    const result = XMLValidator.validate(readFileSync(join(DIST, file), 'utf-8'));
    assert.equal(result, true, `${file}: ${JSON.stringify(result)}`);
  }
});

test('internal links resolve', () => {
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf-8');
    const refs = [...html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)].map((m) => m[1]);
    for (const ref of refs) {
      const path = join(DIST, ref);
      const resolves =
        existsSync(path) &&
        (statSync(path).isFile() || existsSync(join(path, 'index.html')));
      assert.ok(resolves, `${file}: broken internal link ${ref}`);
    }
  }
});

test('every page is within the compressed weight budget', () => {
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf-8');
    // The budget excludes media by design. Rendered diagrams are images
    // that happen to travel inline as data URIs — collapse their payloads
    // before weighing, as an <img src> URL would not count either.
    const withoutMedia = html.replace(/data:image\/[^"']*/g, 'data:image/_');
    let bytes = gzipSync(withoutMedia).length;
    for (const [, href] of html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="(\/[^"]+)"/g)) {
      bytes += gzipSync(readFileSync(join(DIST, href))).length;
    }
    assert.ok(
      bytes < PAGE_WEIGHT_BUDGET,
      `${file}: ${bytes} bytes gz exceeds ${PAGE_WEIGHT_BUDGET}`,
    );
  }
});

test('HTML and .md carry equivalent substantive content', () => {
  for (const { slug, source, published } of articles.filter((a) => a.published)) {
    const md = markdownText(source);
    const html = htmlText(
      readFileSync(join(DIST, 'writing', slug, 'index.html'), 'utf-8'),
    );
    const grams = shingles(md);
    if (grams.length === 0) continue;
    const present = grams.filter((gram) => html.includes(gram)).length;
    const fraction = present / grams.length;
    assert.ok(
      fraction >= EQUIVALENCE_THRESHOLD,
      `${slug}: only ${(fraction * 100).toFixed(1)}% of .md content found in HTML ` +
        `(threshold ${EQUIVALENCE_THRESHOLD * 100}%)`,
    );
  }
});
