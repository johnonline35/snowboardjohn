import { visit } from 'unist-util-visit';

/**
 * Build-time interpretation of ::directive{} blocks in article Markdown.
 *
 * Contract (see AGENTS.md): the raw .md is the agent representation, so every
 * directive's children ARE its static fallback — the transform may add chrome
 * around them but must never depend on client JavaScript to make the content
 * readable. Interactive directives added later mount an island here and keep
 * their fallback children intact.
 *
 * Unknown container/leaf directives fail the build: a typo'd directive name
 * must never silently render as nothing. Text directives (inline `:word`) are
 * left untouched — they are too easy to produce by accident in prose.
 */
const handlers = {
  // :::note ... :::  →  <aside class="note"> ... </aside>
  note(node) {
    node.data = {
      hName: 'aside',
      hProperties: { className: ['note'] },
    };
  },

  // :::figure{caption="…"} ... :::  →  <figure> ... <figcaption>…</figcaption></figure>
  // The caption is the figure's prose explanation, so it is mandatory; it also
  // becomes the alt text of any diagram rendered inside (rehype-diagram-alt).
  figure(node, file) {
    const caption = node.attributes?.caption;
    if (!caption) {
      throw new Error(
        `:::figure in ${file.path ?? 'unknown file'} is missing its ` +
          `caption attribute: :::figure{caption="…"}`,
      );
    }
    node.data = {
      hName: 'figure',
      hProperties: { className: ['figure'] },
    };
    node.children.push({
      type: 'paragraph',
      data: { hName: 'figcaption' },
      children: [{ type: 'text', value: caption }],
    });
  },
};

export default function remarkSiteDirectives() {
  return (tree, file) => {
    visit(tree, ['containerDirective', 'leafDirective'], (node) => {
      const handler = handlers[node.name];
      if (!handler) {
        throw new Error(
          `Unknown directive ::${node.name} in ${file.path ?? 'unknown file'}. ` +
            `Known directives: ${Object.keys(handlers).join(', ')}`,
        );
      }
      handler(node, file);
    });

    // Every diagram and chart must carry its caption: mermaid and chart
    // fences are only valid as direct children of a :::figure directive.
    visit(tree, 'code', (node, _index, parent) => {
      if (
        (node.lang === 'mermaid' || node.lang === 'chart') &&
        !(parent?.type === 'containerDirective' && parent.name === 'figure')
      ) {
        throw new Error(
          `\`\`\`${node.lang} fence in ${file.path ?? 'unknown file'} must sit ` +
            `inside :::figure{caption="…"} so it has a caption.`,
        );
      }
    });
  };
}
