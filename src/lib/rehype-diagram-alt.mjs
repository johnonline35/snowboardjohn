import { visit } from 'unist-util-visit';

/**
 * Runs after rehype-mermaid: inside every <figure>, copy the figcaption text
 * onto any <img> that has no alt, so a rendered diagram stays described for
 * screen readers (the SVG text lives inside an img data URI and is otherwise
 * invisible to them).
 */
export default function rehypeDiagramAlt() {
  return (tree) => {
    visit(tree, { type: 'element', tagName: 'figure' }, (figure) => {
      let caption = '';
      visit(figure, { type: 'element', tagName: 'figcaption' }, (figcaption) => {
        visit(figcaption, 'text', (text) => {
          caption += text.value;
        });
      });
      if (!caption) return;
      visit(figure, { type: 'element', tagName: 'img' }, (img) => {
        if (!img.properties.alt) img.properties.alt = caption;
      });
    });
  };
}
