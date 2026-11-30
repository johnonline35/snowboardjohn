import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { APIContext } from 'astro';
import { publishedArticles } from '../../lib/writing';

// The agent representation: the canonical source file, served verbatim —
// frontmatter included. Nothing is generated or converted, so it cannot
// drift from what humans read (the HTML is built from this same file).
export async function getStaticPaths() {
  const posts = await publishedArticles();
  return posts.map((post) => ({ params: { id: post.id } }));
}

export async function GET({ params }: APIContext) {
  // Resolved from the project root: the endpoint is bundled into dist at
  // build time, so import.meta.url would point at the bundle, not src/.
  const source = await readFile(
    join(process.cwd(), 'src/content/writing', `${params.id}.md`),
    'utf-8',
  );
  return new Response(source, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
