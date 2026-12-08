// Draws the htop screen (lines of { text, role } segments) as SVG text, shared by every theme.
export const HTOP_COLS = 100;

export function escapeXml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// colors: role -> { fill, bg?, weight? }. Every line is pinned to cols * charW so bars, columns and
// background runs line up in whatever monospace font the viewer has.
export function drawHtopGrid(screen, { x, y, charW, lineH, size, family, colors, rowClass = () => "", rowStyle = () => "" }) {
  const out = [];
  screen.lines.forEach((segs, i) => {
    const baseline = y + i * lineH;
    let col = 0;
    let rects = "";
    let spans = "";
    for (const seg of segs) {
      const len = [...seg.text].length;
      const c = colors[seg.role] ?? colors.fg;
      if (c.bg) rects += `<rect x="${(x + col * charW).toFixed(1)}" y="${(baseline - lineH * 0.76).toFixed(1)}" width="${(len * charW).toFixed(1)}" height="${lineH}" fill="${c.bg}"/>`;
      spans += `<tspan fill="${c.fill}"${c.weight ? ` font-weight="${c.weight}"` : ""}>${escapeXml(seg.text)}</tspan>`;
      col += len;
    }
    const cls = rowClass(i);
    const style = rowStyle(i);
    out.push(`<g${cls ? ` class="${cls}"` : ""}${style ? ` style="${style}"` : ""}>${rects}<text x="${x}" y="${baseline}" font-size="${size}" font-family="${family}" xml:space="preserve" textLength="${(col * charW).toFixed(1)}" lengthAdjust="spacingAndGlyphs">${spans}</text></g>`);
  });
  return out.join("\n");
}
