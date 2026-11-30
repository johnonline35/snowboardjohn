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

export function readingMinutes(body: string | undefined): number {
  const words = (body ?? '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
