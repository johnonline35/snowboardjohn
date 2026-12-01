import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Single source of truth for article metadata. Every output — HTML pages,
// .md alternates, RSS, sitemap, llms.txt — derives from this schema.
const writing = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/writing' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    status: z.enum(['draft', 'published']).default('draft'),
    // Research classification, required on every article (meanings documented
    // in AGENTS.md): meta, perspective, survey, investigation, experiment,
    // engineering.
    kind: z.enum(['meta', 'perspective', 'survey', 'investigation', 'experiment', 'engineering']),
    // Unlisted articles stay published (URL, .md, RSS, llms.txt) but are
    // left out of the homepage Writing list — e.g. the site colophon.
    listed: z.boolean().default(true),
    tags: z.array(z.string()).default([]),
    // Research provenance: renders the article's footer linking claim → evidence.
    research: z
      .object({
        repository: z.url().optional(),
        commit: z.string().optional(),
        experiment: z.string().optional(),
        dataset: z.string().optional(),
      })
      .optional(),
  }),
});

export const collections = { writing };
