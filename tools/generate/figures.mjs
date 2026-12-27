/**
 * SVG diagrams for geometry items.
 *
 * Every figure is built from the same values that render its stem, so a diagram
 * cannot disagree with the question it belongs to - the same principle the
 * answer keys follow.
 *
 * ETS's convention, which these follow:
 *
 *   - Geometric figures are drawn to scale for lines and angles unless the
 *     figure says otherwise, so a triangle with legs 5 and 12 is drawn with
 *     that ratio and its right angle is a right angle. Where a figure cannot
 *     honour that - a cylinder drawn in perspective, or a shape whose unknown
 *     side is the thing being asked about - it carries a "Figure not drawn to
 *     scale" note.
 *   - Coordinate systems are always drawn to scale.
 *
 * Output is a plain SVG string with no external dependencies, so it builds the
 * same way under Node for the CLI verifier and in the browser bundle. Colours
 * come from `currentColor` and a muted variant, so the figures inherit the
 * page's own text colour instead of hard-coding black.
 */

const STROKE = 'currentColor';
const MUTED = 'rgba(100,116,139,0.85)';
const FILL = 'rgba(148,163,184,0.18)';

/** Wrap a figure body in a sized, labelled SVG root. */
function svg(width, height, body, title, { notToScale = false } = {}) {
  const note = notToScale
    ? `<text x="${width / 2}" y="${height - 4}" text-anchor="middle" font-size="11" fill="${MUTED}" font-style="italic">Figure not drawn to scale</text>`
    : '';
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}"`,
    ` width="${width}" height="${height}" fill="none" stroke-linecap="round" stroke-linejoin="round">`,
    `<title>${esc(title)}</title>`,
    body,
    note,
    '</svg>',
  ].join('');
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** A text label. */
function label(x, y, text, { anchor = 'middle', size = 13, muted = false, italic = false } = {}) {
  return `<text x="${r(x)}" y="${r(y)}" text-anchor="${anchor}" font-size="${size}" fill="${muted ? MUTED : STROKE}"`
    + `${italic ? ' font-style="italic"' : ''} stroke="none">${esc(text)}</text>`;
}

const r = (n) => Math.round(n * 100) / 100;

/** The small square that marks a right angle, drawn inside the corner. */
function rightAngleMark(cx, cy, dx, dy, size = 12) {
  const p1 = `${r(cx + dx * size)},${r(cy)}`;
  const p2 = `${r(cx + dx * size)},${r(cy + dy * size)}`;
  const p3 = `${r(cx)},${r(cy + dy * size)}`;
  return `<polyline points="${p1} ${p2} ${p3}" stroke="${MUTED}" stroke-width="1.5"/>`;
}

/**
 * A right triangle with its legs labelled, drawn to the true ratio of the legs.
 *
 * `unknown` names the side the question asks for; it is labelled with a question
 * mark rather than its value, so the figure does not answer the question.
 */
export function rightTriangle({ legA, legB, hyp, unknown = 'hyp', title = 'Right triangle' }) {
  const W = 260, H = 190, pad = 34;
  // Fit the true leg ratio into the box.
  const scale = Math.min((W - pad * 2) / legA, (H - pad * 2) / legB);
  const bx = pad, by = H - pad;
  const w = legA * scale, h = legB * scale;

  // Put the hypotenuse label outside the triangle, by pushing it from the
  // hypotenuse's midpoint along the normal that points away from the right
  // angle. Offsetting by a fixed dx/dy instead lands the label inside the
  // triangle whenever one leg is much longer than the other.
  const midX = bx + w / 2, midY = by - h / 2;
  const [nx, ny] = norm([midX, midY], [bx, by]);

  const body = [
    `<polygon points="${r(bx)},${r(by)} ${r(bx + w)},${r(by)} ${r(bx)},${r(by - h)}" fill="${FILL}" stroke="${STROKE}" stroke-width="2"/>`,
    rightAngleMark(bx, by, 1, -1),
    label(bx + w / 2, by + 18, unknown === 'legA' ? '?' : String(legA)),
    label(bx - 10, by - h / 2, unknown === 'legB' ? '?' : String(legB), { anchor: 'end' }),
    label(midX + nx * 20, midY + ny * 20 + 4, unknown === 'hyp' ? '?' : String(hyp)),
  ].join('');
  return svg(W, H, body, title);
}

/** A circle with its radius drawn and labelled. */
export function circleFigure({ radius, title = 'Circle with labelled radius' }) {
  const W = 220, H = 200;
  const cx = W / 2, cy = H / 2 - 6, R = 68;
  const body = [
    `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${FILL}" stroke="${STROKE}" stroke-width="2"/>`,
    `<line x1="${cx}" y1="${cy}" x2="${r(cx + R)}" y2="${cy}" stroke="${MUTED}" stroke-width="1.5" stroke-dasharray="4 3"/>`,
    `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${STROKE}" stroke="none"/>`,
    label(cx + R / 2, cy - 8, String(radius)),
  ].join('');
  return svg(W, H, body, title);
}

/** A rectangle, drawn to the true ratio of its sides. */
export function rectangleFigure({ width, height, title = 'Rectangle with labelled sides' }) {
  const W = 260, H = 190, pad = 32;
  const scale = Math.min((W - pad * 2) / width, (H - pad * 2) / height);
  const w = width * scale, h = height * scale;
  const x = (W - w) / 2, y = (H - h) / 2 - 4;
  const body = [
    `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${FILL}" stroke="${STROKE}" stroke-width="2"/>`,
    label(x + w / 2, y + h + 20, String(width)),
    label(x - 10, y + h / 2 + 4, String(height), { anchor: 'end' }),
  ].join('');
  return svg(W, H, body, title);
}

/** A square, drawn square, with one side labelled. */
export function squareFigure({ side, title = 'Square with labelled side' }) {
  const W = 200, H = 180;
  const s = 110;
  const x = (W - s) / 2, y = (H - s) / 2 - 4;
  const body = [
    `<rect x="${r(x)}" y="${r(y)}" width="${s}" height="${s}" fill="${FILL}" stroke="${STROKE}" stroke-width="2"/>`,
    rightAngleMark(x, y + s, 1, -1, 10),
    label(x + s / 2, y + s + 20, String(side)),
  ].join('');
  return svg(W, H, body, title);
}

/**
 * A regular polygon with n sides, with one interior angle marked.
 *
 * The vertices are placed on a circle, so the figure really is regular and its
 * angles really are the angles the question is about.
 */
export function regularPolygon({ n, title }) {
  const W = 230, H = 215;
  const cx = W / 2, cy = H / 2 - 4, R = 80;
  // Start at the top and go clockwise, which puts a flat edge at the bottom for
  // even n and a vertex at the top for odd n - the way these are usually drawn.
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
  }
  const poly = pts.map(([x, y]) => `${r(x)},${r(y)}`).join(' ');

  // Mark the interior angle at the top vertex with a small arc between the two
  // edges meeting there.
  const [vx, vy] = pts[0];
  const toPrev = norm(pts[n - 1], pts[0]);
  const toNext = norm(pts[1], pts[0]);
  const a1 = [vx + toPrev[0] * 20, vy + toPrev[1] * 20];
  const a2 = [vx + toNext[0] * 20, vy + toNext[1] * 20];

  // The arc has to bulge into the polygon, not away from it. Sweep flag 0 takes
  // the short way round on the inside here; flag 1 drew the angle outside the
  // shape, marking the exterior angle while the question asked about the
  // interior one. The "?" sits just inside the vertex, on the bisector.
  const [ix, iy] = norm([cx, cy], [vx, vy]);
  const body = [
    `<polygon points="${poly}" fill="${FILL}" stroke="${STROKE}" stroke-width="2"/>`,
    `<path d="M ${r(a1[0])} ${r(a1[1])} A 20 20 0 0 0 ${r(a2[0])} ${r(a2[1])}" stroke="${MUTED}" stroke-width="1.5"/>`,
    label(vx + ix * 36, vy + iy * 36 + 4, '?'),
    label(cx, H - 6, `regular ${n}-gon`, { size: 11, muted: true }),
  ].join('');
  return svg(W, H, body, title ?? `Regular polygon with ${n} sides`);
}

/** Unit vector from b towards a. */
function norm(a, b) {
  const dx = a[0] - b[0], dy = a[1] - b[1];
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

/**
 * An xy-plane with two points plotted and joined.
 *
 * Coordinate systems are always drawn to scale, so the axes here use one step
 * per unit and the plotted points sit where their coordinates say.
 */
export function coordinatePlane({ points, title = 'Two points in the xy-plane' }) {
  const all = points.flatMap(([x, y]) => [Math.abs(x), Math.abs(y)]);
  const extent = Math.max(6, Math.ceil(Math.max(...all) + 1));
  const W = 250, H = 250;
  const cx = W / 2, cy = H / 2;
  const step = (W / 2 - 18) / extent;

  const gx = (x) => cx + x * step;
  const gy = (y) => cy - y * step;

  const grid = [];
  for (let i = -extent; i <= extent; i++) {
    const o = i === 0 ? 0 : 1;
    if (!o) continue;
    grid.push(`<line x1="${r(gx(i))}" y1="6" x2="${r(gx(i))}" y2="${H - 6}" stroke="${MUTED}" stroke-width="0.4" opacity="0.5"/>`);
    grid.push(`<line x1="6" y1="${r(gy(i))}" x2="${W - 6}" y2="${r(gy(i))}" stroke="${MUTED}" stroke-width="0.4" opacity="0.5"/>`);
  }

  const marks = points.map(([x, y]) => [
    `<circle cx="${r(gx(x))}" cy="${r(gy(y))}" r="4" fill="${STROKE}" stroke="none"/>`,
    label(gx(x) + 8, gy(y) - 8, `(${x}, ${y})`, { anchor: 'start', size: 12 }),
  ].join('')).join('');

  const [p, q] = points;
  const join = p && q
    ? `<line x1="${r(gx(p[0]))}" y1="${r(gy(p[1]))}" x2="${r(gx(q[0]))}" y2="${r(gy(q[1]))}" stroke="${STROKE}" stroke-width="2" stroke-dasharray="5 3"/>`
    : '';

  const body = [
    grid.join(''),
    `<line x1="6" y1="${cy}" x2="${W - 6}" y2="${cy}" stroke="${STROKE}" stroke-width="1.5"/>`,
    `<line x1="${cx}" y1="6" x2="${cx}" y2="${H - 6}" stroke="${STROKE}" stroke-width="1.5"/>`,
    label(W - 10, cy - 6, 'x', { anchor: 'end', size: 12, italic: true, muted: true }),
    label(cx + 8, 16, 'y', { anchor: 'start', size: 12, italic: true, muted: true }),
    join,
    marks,
  ].join('');
  return svg(W, H, body, title);
}

/**
 * A right circular cylinder in perspective, with radius and height labelled.
 *
 * A solid drawn on a flat page cannot be to scale in the sense the convention
 * means, so this one is marked as not drawn to scale.
 */
export function cylinderFigure({ radius, height, title = 'Right circular cylinder' }) {
  const W = 210, H = 230;
  const cx = W / 2;
  const rx = 48, ry = 16;
  const top = 34, bottom = H - 54;

  const body = [
    `<path d="M ${cx - rx} ${top} L ${cx - rx} ${bottom} A ${rx} ${ry} 0 0 0 ${cx + rx} ${bottom} L ${cx + rx} ${top}" fill="${FILL}" stroke="${STROKE}" stroke-width="2"/>`,
    `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="${FILL}" stroke="${STROKE}" stroke-width="2"/>`,
    // The hidden half of the base rim, dashed as a solid's back edge normally is.
    `<path d="M ${cx - rx} ${bottom} A ${rx} ${ry} 0 0 1 ${cx + rx} ${bottom}" stroke="${MUTED}" stroke-width="1.2" stroke-dasharray="4 3"/>`,
    `<line x1="${cx}" y1="${top}" x2="${cx + rx}" y2="${top}" stroke="${MUTED}" stroke-width="1.5" stroke-dasharray="4 3"/>`,
    label(cx + rx / 2, top - 6, String(radius), { size: 12 }),
    `<line x1="${cx + rx + 16}" y1="${top}" x2="${cx + rx + 16}" y2="${bottom}" stroke="${MUTED}" stroke-width="1.2"/>`,
    label(cx + rx + 22, (top + bottom) / 2, String(height), { anchor: 'start', size: 12 }),
  ].join('');
  return svg(W, H, body, title, { notToScale: true });
}

/**
 * Two similar triangles side by side, with the scale factor shown.
 *
 * The two are drawn in the true ratio k, so the figure demonstrates the linear
 * scaling whose effect on area is the point of the question.
 */
export function similarTriangles({ k, title = 'Two similar triangles' }) {
  const W = 290, H = 170, pad = 22;
  const smallBase = Math.min(46, (W - pad * 3) / (1 + k));
  const bigBase = smallBase * k;
  const ratio = 0.8; // height-to-base ratio, the same for both so they are similar
  const baseY = H - 26;

  const tri = (x, base) => {
    const h = base * ratio;
    return `<polygon points="${r(x)},${r(baseY)} ${r(x + base)},${r(baseY)} ${r(x + base * 0.38)},${r(baseY - h)}"`
      + ` fill="${FILL}" stroke="${STROKE}" stroke-width="2"/>`;
  };

  const x1 = pad;
  const x2 = W - pad - bigBase;
  const body = [
    tri(x1, smallBase),
    tri(x2, bigBase),
    label(x1 + smallBase / 2, baseY + 18, '1', { size: 12 }),
    label(x2 + bigBase / 2, baseY + 18, String(k), { size: 12 }),
    label(W / 2, 18, `sides in ratio 1 : ${k}`, { size: 11, muted: true }),
  ].join('');
  return svg(W, H, body, title);
}
