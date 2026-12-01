# Build plan

Governing principle: **boring publishing infrastructure supporting interesting
computational research.** Initial site implementation capped at one working
day; the engineering sophistication belongs in the published research.

## Decisions (settled)

| Decision | Choice |
| --- | --- |
| Hosting | Cloudflare Workers, static assets (`wrangler.jsonc`, no Docker/nginx) |
| DNS | snowboardjohn.dev zone on Cloudflare; registrar Porkbun |
| Content format | Plain Markdown + `remark-directive` — not MDX; the source file is the agent representation |
| Framework | Astro (fully static), Tailwind v4 CSS-first |
| Repository | Public, single Astro app, no monorepo |
| CI | GitHub Actions gates every deploy; Dokploy-style blind autodeploy explicitly rejected |
| Launch navigation | Writing · About · RSS only |

## Architectural principles

- Reading requires no JavaScript and no server; content is plain files in git.
- `src/content.config.ts` (zod schema) is the single source of truth for every
  output: HTML, `.md` alternates, RSS, sitemap, `llms.txt`.
- The canonical `.md` is served verbatim at `/writing/<slug>.md`, advertised
  with `<link rel="alternate" type="text/markdown">`.
- Every `::directive{}` carries a static fallback (description + data link) in
  the source.
- Frontmatter includes an optional `research:` group (repository, commit,
  dataset) rendering a provenance footer — every substantial technical claim
  should trace back to source code, evidence, or a reproducible implementation.
- No tracking. Initial page weight under 100 KB compressed, excluding media.

## Versions (researched against the npm registry, 2026-11-30)

| Dependency | Version | Notes |
| --- | --- | --- |
| Node | 24.22.3 (`.nvmrc`) | LTS Krypton, installed locally; satisfies Astro (>=22.23.4) and wrangler (>=22.12) |
| astro | ^7.4.13 | Latest stable |
| @astrojs/rss | ^4.0.19 | |
| @astrojs/sitemap | ^3.7.6 | |
| @astrojs/check | ^0.9.12 | For `astro check` in CI |
| tailwindcss + @tailwindcss/vite | ^4.3.5 | Vite plugin peer-compatible with Astro's vite 8 |
| remark-directive | ^4.0.0 | + unist-util-visit ^5.2.0, hastscript ^9.0.3 for the directive plugin |
| zod | — (none) | Astro 7 bundles zod ^4.6.7; content schemas import `z` from `astro:content` — adding our own copy would create a second source |
| typescript | ^6.0.3 | Latest 6.x. TS 7 (native compiler, 7.0.2) deliberately avoided — jce-site hit problems with it; revisit later |
| wrangler | ^4.169.1 | Dev dependency; CI deploys via `npx wrangler deploy` so the version is lockfile-pinned, not a marketplace action |
| rehype-mermaid | ^3.0.0 | Build-time Mermaid → static SVG (researched 2026-12-01); needs `syntaxHighlight.excludeLangs: ['mermaid']` so Shiki leaves the fence alone |
| playwright | ^1.65.1 | rehype-mermaid peer; Chromium launched only when a mermaid fence exists in content |
| actions/checkout | v7 | |
| actions/setup-node | v7 | |

## CI checks (all launch-day)

1. `npm ci` + typecheck + `astro build`
2. Content conforms to schema; drafts (`status: draft`) excluded from output
   and from every index (llms.txt, RSS, sitemap)
3. Internal links resolve; RSS and sitemap are valid XML
4. Every published article has a `.md` alternate and an `alternate` link tag
5. No unexpected client JS on article pages
6. Initial page weight under 100 KB compressed
7. HTML and `.md` contain equivalent substantive content (agent/human parity,
   not just existence of the alternate)
8. Token counts per representation measured and reported at build time
   (informational — measure, don't assume)

Deploy: push to `main` → checks → `wrangler deploy` → fetch
`/version.json` and compare the git SHA; mismatch fails the run.

## Launch order

1. ✅ Scaffold repo (skills, hooks, AGENTS.md, `.nvmrc`)
2. ✅ Minimal Astro site: typography, Writing · About · RSS, one stub post
   exercising the schema and one directive
3. ✅ Agent-native endpoints: `.md` alternates, link tags, RSS, sitemap,
   `llms.txt`, `robots.txt` (crawler policy intentional; training crawlers
   allowed for now — revisit deliberately)
4. ✅ CI workflow (checks job; deploy job arrives with step 5 so `main` stays green)
5. ✅ `wrangler.jsonc` + first deploy — live at
   https://snowboardjohn.johnchildseddy.workers.dev; CI deploys on green
   checks and fails the run unless `version.json` serves the pushed SHA
6. ✅ DNS cutover — zone active on Cloudflare, custom domain attached,
   certificate issued; Porkbun parking records deleted during zone import
7. ✅ End-to-end verified: CI's verify step gates every deploy on
   https://snowboardjohn.dev/version.json serving the pushed SHA

Account steps John does when reached: Cloudflare account + zone, nameserver
switch at Porkbun, `wrangler login`, `CLOUDFLARE_API_TOKEN` Actions secret.

## Deferred — built only when its trigger arrives

| Deferred | Trigger |
| --- | --- |
| Agent execution trace player | A recorded trace worth publishing (strongest candidate for the first reusable component) |
| DuckDB-Wasm experiment explorer | A substantial experimental dataset |
| Rust/WASM simulation engine | An article with a real computational problem |
| WebGPU demos | A GPU workload |
| Durable Objects / Workers compute | An experiment needing shared state or edge computation |
| MCP server | Enough published content to justify discovery tooling |
| Lab section | First interactive experiment |
| Code section | A collection of independent tools |
| Monorepo workspaces | A second independent package |
| Structured JSON metadata endpoints | A consumer that needs them |
| `/research-review` skill | Written alongside the first real article draft. Calibrate on the editorial checklist: abstract, explicit research question, definitions, methodology, results, limitations, conclusions, pinned source references, original sources, reproduction instructions; diagrams have textual equivalents |
| LLM-based agent-readiness evals (can models find/extract/cite/reproduce?) | After several articles |
