# snowboardjohn.dev

Notes on agent systems, inference infrastructure, and software engineering —
published for humans and agents from the same source.

Every article is a plain Markdown file. The site build produces the HTML page;
the source file itself is served verbatim as the Markdown alternate
(`/writing/<slug>.md`), advertised via `<link rel="alternate"
type="text/markdown">`, and indexed in `llms.txt`. Articles that describe
experiments link to their source code, data, and reproduction instructions.

**Principles:** static HTML, zero client-side JavaScript for reading, no
database, no tracking, content as plain files in git. Interactive
demonstrations load on demand via build-time directives with static fallbacks.

**Stack:** [Astro](https://astro.build) (static output), plain Markdown +
[remark-directive](https://github.com/remarkjs/remark-directive), deployed as
Cloudflare Workers static assets. CI validates content schema, internal links,
feeds, and the zero-JS invariant before anything deploys.
