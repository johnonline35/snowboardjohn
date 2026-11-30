import type { APIContext } from 'astro';
import { publishedArticles } from '../lib/writing';

// llms.txt (https://llmstxt.org): a curated index for agents. Each entry
// links the Markdown representation — the canonical source — not the HTML.
export async function GET(context: APIContext) {
  const posts = await publishedArticles();
  const site = context.site!.href.replace(/\/$/, '');

  const lines = [
    '# snowboardjohn.dev',
    '',
    '> Notes on agent systems, inference infrastructure and software engineering,',
    '> by John Childs-Eddy. Every article is published as plain Markdown; the',
    '> `.md` URL below is the canonical source file, served verbatim.',
    '',
    '## Writing',
    '',
    ...posts.map(
      (post) =>
        `- [${post.data.title}](${site}/writing/${post.id}.md): ${post.data.description}`,
    ),
    '',
    '## Optional',
    '',
    `- [RSS feed](${site}/rss.xml)`,
    `- [About the author](${site}/about/)`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
