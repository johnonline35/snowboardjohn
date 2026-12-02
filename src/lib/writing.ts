import { getCollection } from 'astro:content';

// The one query every output uses: published articles, newest first.
export async function publishedArticles() {
  const posts = await getCollection('writing', ({ data }) => data.status === 'published');
  return posts.sort((a, b) => b.data.published.valueOf() - a.data.published.valueOf());
}

// Stable note numbers: chronological, oldest = 001.
export async function noteNumbers(): Promise<Map<string, string>> {
  const posts = await publishedArticles();
  const byAge = [...posts].reverse();
  return new Map(byAge.map((post, i) => [post.id, String(i + 1).padStart(3, '0')]));
}

// Estimated reading time from the Markdown body at ~230 wpm, excluding
// fenced blocks (code, mermaid and chart specs are looked at, not read).
export function readingMinutes(body: string | undefined): number {
  const prose = (body ?? '').replace(/```[\s\S]*?```/g, ' ');
  const words = prose.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}
