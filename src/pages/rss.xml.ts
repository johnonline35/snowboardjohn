import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { publishedArticles } from '../lib/writing';

export async function GET(context: APIContext) {
  const posts = await publishedArticles();
  return rss({
    title: 'snowboardjohn.dev',
    description:
      'Notes on agent systems, inference infrastructure and software engineering.',
    site: context.site!,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.published,
      link: `/writing/${post.id}/`,
    })),
  });
}
