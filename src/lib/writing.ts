import { getCollection } from 'astro:content';

// The one query every output uses: published articles, newest first.
export async function publishedArticles() {
  const posts = await getCollection('writing', ({ data }) => data.status === 'published');
  return posts.sort((a, b) => b.data.published.valueOf() - a.data.published.valueOf());
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
