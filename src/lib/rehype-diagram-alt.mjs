import { visit } from 'unist-util-visit';

/**
 * Runs after rehype-mermaid, on every <figure> produced by the ::figure
 * directive:
 *
 * 1. Copy the figcaption text onto any <img> that has no alt, so a rendered
 *    diagram stays described for screen readers (the SVG text lives inside an
 *    img data URI and is otherwise invisible to them).
 * 2. Wrap the diagram in a checkbox + label pair that global.css turns into a
 *    CSS-only lightbox: checking the (visually hidden, focusable) box
 *    repositions the same <picture> into a fixed full-viewport overlay with
 *    the caption. Keeps the zero-client-JavaScript guarantee and avoids
 *    duplicating the SVG payload.
 */
export default function rehypeDiagramAlt() {
  return (tree) => {
    let counter = 0;
    visit(tree, { type: 'element', tagName: 'figure' }, (figure) => {
      let caption = '';
      visit(figure, { type: 'element', tagName: 'figcaption' }, (figcaption) => {
        visit(figcaption, 'text', (text) => {
          caption += text.value;
        });
      });
      if (caption) {
        visit(figure, { type: 'element', tagName: 'img' }, (img) => {
          if (!img.properties.alt) img.properties.alt = caption;
        });
      }

      const mediaIndex = figure.children.findIndex(
        (child) =>
          child.type === 'element' &&
          (child.tagName === 'picture' || child.tagName === 'img' || child.tagName === 'svg'),
      );
      if (mediaIndex === -1) return;

      const id = `fz-${++counter}`;
      figure.children.splice(
        mediaIndex,
        1,
        {
          type: 'element',
          tagName: 'input',
          properties: {
            type: 'checkbox',
            id,
            className: ['fz-toggle'],
            ariaLabel: 'Enlarge diagram',
          },
          children: [],
        },
        {
          type: 'element',
          tagName: 'label',
          properties: {
            htmlFor: id,
            className: ['fz-area'],
            title: 'Click to enlarge',
          },
          children: [figure.children[mediaIndex]],
        },
      );
    });
  };
}
