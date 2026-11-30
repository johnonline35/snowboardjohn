---
title: Publishing Markdown for humans and agents
description: How this site publishes a single Markdown file for humans and agents.
published: 2026-11-30
status: published
listed: false
tags: [meta, agents]
research:
  repository: https://github.com/johnonline35/snowboardjohn
---

I wanted agents to be able to read this blog without extracting content from
HTML. Each article is a plain Markdown file with schema-validated
frontmatter. Astro handles the rest at build time.

Articles live in `src/content/writing/`. The build produces:

| Output | Path |
| --- | --- |
| HTML | `/writing/<slug>/` |
| Markdown | `/writing/<slug>.md` |
| RSS | `/rss.xml` |
| Sitemap | `/sitemap-index.xml` |
| Agent index | `/llms.txt` |

The Markdown endpoint reads the original source file, including its
frontmatter. Each HTML page links to its Markdown counterpart:

```html
<link rel="alternate" type="text/markdown"
      href="/writing/one-source-five-representations.md">
```

I added a CI check to catch content lost during HTML rendering. It
normalises both documents and compares consecutive sequences of five words.
At least 90% of the Markdown sequences must appear in the extracted HTML
text for the check to pass.

It's a fairly crude check, but it should catch substantial omissions.

I considered MDX for interactive articles, but the raw files would contain
imports, JSX and references to components that aren't available to the
reader.

Instead, I use Markdown directives with a small remark plugin:

```markdown
:::note
This content is readable in both formats.
:::
```

The plugin renders this as an HTML aside. In the Markdown file, the text
remains readable without processing the directive.

I plan to use the same approach for interactive experiments. A trace
visualisation, for example, would include a written description of the trace
and a link to the underlying data.

The site currently ships no client-side JavaScript. CI checks the build
output for JavaScript files and inline scripts.

When I need interactive components, I'll load them independently of the
article. Everything else will remain static.

The [source code](https://github.com/johnonline35/snowboardjohn) is
available on GitHub.
