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
      handler(node);
    });
  };
}
