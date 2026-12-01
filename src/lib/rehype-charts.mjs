import { visit } from 'unist-util-visit';

/**
 * Build-time data charts: a ```chart fence holds a small JSON spec (readable
 * data in the served .md) and renders to inline SVG here. The SVG uses CSS
 * custom properties and classes from global.css, so it follows the page
 * theme without shipping light/dark variants, and carries native <title>
 * tooltips — no client JavaScript.
 *
 * Specs: { type: "bars", title, subtitle, unit, max,
 *          rows: [{ label, value, note? }] }
 *        { type: "columns", title, subtitle, unit, max,
 *          groups: [..], series: [{ name, values: [..] }] (max 2 series) }
 *        { type: "matrix", title, columns: [c1, c2], rows: [r1, r2],
 *          cells: [[{ label, note, tone }, ..], ..]
 *          tone: good | warn | bad | neutral (reinforces the label, never
 *          replaces it) }
 */

const W = 680;

const h = (tagName, properties = {}, children = []) => ({
  type: 'element',
  tagName,
  properties,
  children,
});
const t = (value) => ({ type: 'text', value: String(value) });

// Horizontal bar anchored at the left baseline, rounded data end on the right.
function barRight(x, y, w, hgt, r) {
  const rr = Math.min(r, w, hgt / 2);
  return (
    `M${x},${y} h${(w - rr).toFixed(2)} a${rr},${rr} 0 0 1 ${rr},${rr} ` +
    `v${(hgt - 2 * rr).toFixed(2)} a${rr},${rr} 0 0 1 ${-rr},${rr} h${-(w - rr).toFixed(2)} z`
  );
}

// Vertical column anchored at the bottom baseline, rounded data end on top.
function barTop(x, y, w, hgt, r) {
  const rr = Math.min(r, hgt, w / 2);
  return (
    `M${x},${(y + hgt).toFixed(2)} v${-(hgt - rr).toFixed(2)} a${rr},${rr} 0 0 1 ${rr},${-rr} ` +
    `h${(w - 2 * rr).toFixed(2)} a${rr},${rr} 0 0 1 ${rr},${rr} v${(hgt - rr).toFixed(2)} z`
  );
}

function header(spec) {
  const nodes = [
    h('text', { x: 0, y: 20, className: ['chart-title'] }, [t(spec.title)]),
  ];
  if (spec.subtitle) {
    nodes.push(h('text', { x: 0, y: 42, className: ['chart-sub'] }, [t(spec.subtitle)]));
  }
  return nodes;
}

function formatValue(value, unit) {
  const text = Number.isInteger(value) ? String(value) : String(value);
  return unit === '$' ? `$${text}` : `${text}${unit ?? ''}`;
}

function renderBars(spec) {
  const gutter = 92; // value column to the right of the track
  const trackW = W - gutter;
  const top = spec.subtitle ? 64 : 44;
  const rowH = 62;
  const height = top + spec.rows.length * rowH;
  const children = header(spec);

  spec.rows.forEach((row, i) => {
    const y = top + i * rowH;
    const w = Math.max(0, (row.value / spec.max) * trackW);
    const group = h('g', {}, [
      h('title', {}, [
        t(`${row.label}: ${formatValue(row.value, spec.unit)}${row.note ? ` · ${row.note}` : ''}`),
      ]),
      h('text', { x: 0, y: y + 13, className: ['chart-label'] }, [t(row.label)]),
      ...(row.note
        ? [h('text', { x: W, y: y + 13, 'text-anchor': 'end', className: ['chart-sub'] }, [t(row.note)])]
        : []),
      h('rect', { x: 0, y: y + 22, width: trackW, height: 20, rx: 4, className: ['chart-track'] }),
      h('path', { d: barRight(0, y + 22, w, 20, 4), className: ['chart-bar'] }),
      h('text', { x: W, y: y + 37, 'text-anchor': 'end', className: ['chart-value'] }, [
        t(formatValue(row.value, spec.unit)),
      ]),
    ]);
    children.push(group);
  });

  return { children, height };
}

function renderColumns(spec) {
  const padL = 44;
  const padR = 4;
  const plotTop = spec.subtitle ? 64 : 44;
  const plotH = 220;
  const baseline = plotTop + plotH;
  const plotW = W - padL - padR;
  const slot = plotW / spec.groups.length;
  const barW = Math.min(44, (slot - 24) / spec.series.length - 2);
  const pairW = spec.series.length * barW + (spec.series.length - 1) * 2;
  const children = header(spec);

  const ticks = 4;
  for (let i = 0; i <= ticks; i++) {
    const v = (spec.max / ticks) * i;
    const y = baseline - (v / spec.max) * plotH;
    if (i > 0) {
      children.push(
        h('line', { x1: padL, y1: y, x2: W - padR, y2: y, className: ['chart-grid'] }),
      );
    }
    children.push(
      h('text', { x: padL - 8, y: y + 4, 'text-anchor': 'end', className: ['chart-tick'] }, [
        t(formatValue(v, spec.unit)),
      ]),
    );
  }
  children.push(
    h('line', { x1: padL, y1: baseline, x2: W - padR, y2: baseline, className: ['chart-axis'] }),
  );

  spec.groups.forEach((group, gi) => {
    const x0 = padL + slot * gi + (slot - pairW) / 2;
    spec.series.forEach((series, si) => {
      const value = series.values[gi];
      const hgt = Math.max(0, (value / spec.max) * plotH);
      children.push(
        h('g', {}, [
          h('title', {}, [t(`${series.name} · ${group}: ${formatValue(value, spec.unit)}`)]),
          h('path', {
            d: barTop(x0 + si * (barW + 2), baseline - hgt, barW, hgt, 4),
            className: [`chart-s${si + 1}`],
          }),
        ]),
      );
    });
    children.push(
      h(
        'text',
        { x: padL + slot * gi + slot / 2, y: baseline + 20, 'text-anchor': 'middle', className: ['chart-label'] },
        [t(group)],
      ),
    );
  });

  // Legend: centred row of swatch + name, identity never colour-alone (named
  // here and in per-bar tooltips).
  const itemWidths = spec.series.map((s) => 18 + s.name.length * 7.2 + 26);
  const legendW = itemWidths.reduce((a, b) => a + b, 0);
  let lx = (W - legendW) / 2;
  const legendY = baseline + 48;
  spec.series.forEach((series, si) => {
    children.push(
      h('circle', { cx: lx + 5, cy: legendY - 4, r: 5, className: [`chart-s${si + 1}`] }),
      h('text', { x: lx + 18, y: legendY, className: ['chart-legend'] }, [t(series.name)]),
    );
    lx += itemWidths[si];
  });

  return { children, height: legendY + 12 };
}

function renderMatrix(spec) {
  const gutter = 108; // row labels
  const gap = 10;
  const cellW = (W - gutter - gap) / 2;
  const cellH = 112;
  const headerTop = 24; // chart title
  const colHeadY = headerTop + 30;
  const gridTop = colHeadY + 14;
  const children = [
    h('text', { x: gutter + cellW + gap / 2, y: headerTop, 'text-anchor': 'middle', className: ['chart-title'] }, [
      t(spec.title),
    ]),
  ];

  spec.columns.forEach((col, ci) => {
    children.push(
      h(
        'text',
        { x: gutter + ci * (cellW + gap) + cellW / 2, y: colHeadY, 'text-anchor': 'middle', className: ['chart-sub'] },
        [t(col)],
      ),
    );
  });

  spec.rows.forEach((row, ri) => {
    const y = gridTop + ri * (cellH + gap);
    children.push(
      h('text', { x: gutter - 16, y: y + cellH / 2 + 4, 'text-anchor': 'end', className: ['chart-label'] }, [t(row)]),
    );
    spec.cells[ri].forEach((cell, ci) => {
      const x = gutter + ci * (cellW + gap);
      children.push(
        h('g', {}, [
          h('title', {}, [t(`${spec.rows[ri]} · ${spec.columns[ci]}: ${cell.label} — ${cell.note}`)]),
          h('rect', { x, y, width: cellW, height: cellH, rx: 4, className: [`chart-cell-${cell.tone ?? 'neutral'}`] }),
          h('text', { x: x + cellW / 2, y: y + cellH / 2 - 8, 'text-anchor': 'middle', className: ['chart-label'] }, [
            t(cell.label),
          ]),
          h('text', { x: x + cellW / 2, y: y + cellH / 2 + 14, 'text-anchor': 'middle', className: ['chart-sub'] }, [
            t(cell.note),
          ]),
        ]),
      );
    });
  });

  return { children, height: gridTop + 2 * cellH + gap + 4 };
}

export default function rehypeCharts() {
  return (tree, file) => {
    visit(tree, { type: 'element', tagName: 'pre' }, (node, index, parent) => {
      const code = node.children?.find((c) => c.type === 'element' && c.tagName === 'code');
      const classes = code?.properties?.className ?? [];
      if (!classes.includes('language-chart')) return;

      const source = code.children
        .filter((c) => c.type === 'text')
        .map((c) => c.value)
        .join('');
      let spec;
      try {
        spec = JSON.parse(source);
      } catch (error) {
        throw new Error(`Invalid JSON in \`\`\`chart fence in ${file.path ?? 'unknown file'}: ${error.message}`);
      }
      if (spec.type === 'columns' && spec.series.length > 2) {
        throw new Error('```chart columns supports at most two series (validated palette has two slots).');
      }

      const { children, height } =
        spec.type === 'bars'
          ? renderBars(spec)
          : spec.type === 'columns'
            ? renderColumns(spec)
            : spec.type === 'matrix'
              ? renderMatrix(spec)
              : {};
      if (!children) {
        throw new Error(`Unknown chart type "${spec.type}" in ${file.path ?? 'unknown file'}.`);
      }

      parent.children[index] = h(
        'svg',
        {
          viewBox: `0 0 ${W} ${height}`,
          width: '100%',
          role: 'img',
          'aria-label': spec.title,
          className: ['chart'],
        },
        children,
      );
    });
  };
}
