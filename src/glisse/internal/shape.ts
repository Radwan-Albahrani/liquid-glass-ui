// A glass's shape as its styles give it, and where a point stands against its edge: what its rim is painted from
// before the rest of Glisse has loaded (see rim.ts), and what its lenses bend through.

export interface Shape {
  width: number;
  height: number;
  radius: number;
  /**
   * How square its corners are, as CSS's `corner-shape` sets them: the
   * exponent e of their curve, x^e + y^e = radius^e. Left out it's 2, a
   * circle's; a squircle's is 4.
   */
  exponent?: number;
}

/** Where a point stands against a shape's edge. */
export interface Edge {
  /** How far outside the edge it is; negative inside. */
  distance: number;
  /** The way the nearest of the edge faces, outwards, for a point right of the middle and below it: each from 0 to 1. */
  x: number;
  y: number;
}

// CSS's corner-shape makes a box's corners squarer than round: each is a
// superellipse, x^e + y^e = r^e from the corner's centre, where a round
// corner's exponent e is 2 and a squircle's 4. There's no formula for how far
// a point is from such a curve, so it's reckoned from the curve's level,
// r - (x^e + y^e)^(1/e). That reads short by the length of its gradient
// there, 16% short across a squircle's diagonal. Divided by that length it's
// the distance at the edge, where the rim's light and line are drawn. Further
// in, the length is eased to 1, as it is at the corner's centre, where the
// level is the distance again. In a squircle of 28px or more that's within
// 0.03px of the true distance across the rim's light, and within 3% of the
// radius anywhere.

// Where a point in a corner of the given exponent stands against its curve, `x` and `y` being from the corner's centre and both over 0.
function squarer(x: number, y: number, radius: number, exponent: number, edge: Edge): void {
  // As shares of the greater of the two, so that no power overflows.
  const most = Math.max(x, y);
  const across = x / most;
  const down = y / most;
  const level = most * (across ** exponent + down ** exponent) ** (1 / exponent);
  // The way the curve faces there, and the length of its level's gradient.
  const nx = across ** (exponent - 1);
  const ny = down ** (exponent - 1);
  const length = Math.hypot(nx, ny);
  const slope = length / (level / most) ** (exponent - 1);
  const depth = radius - level;
  // Outside the curve there's no centre to ease towards.
  const eased = depth > 0 ? slope + ((1 - slope) * depth) / radius : slope;
  edge.distance = -Math.min(radius, depth / eased);
  edge.x = nx / length;
  edge.y = ny / length;
}

/**
 * Where a point stands against the edge of a rounded rectangle centred on the
 * origin, whose corners are of `radius` and curve by `exponent` (see `Shape`).
 */
export function edgeOf(x: number, y: number, halfWidth: number, halfHeight: number, radius: number, exponent: number, edge: Edge): void {
  const qx = Math.abs(x) - halfWidth + radius;
  const qy = Math.abs(y) - halfHeight + radius;
  if (qx > 0 && qy > 0) {
    if (exponent === 2 || radius <= 0) {
      const length = Math.hypot(qx, qy);
      edge.distance = length - radius;
      edge.x = qx / length;
      edge.y = qy / length;
    } else squarer(qx, qy, radius, exponent, edge);
  } else if (qx > qy) {
    edge.distance = qx - radius;
    edge.x = 1;
    edge.y = 0;
  } else {
    edge.distance = qy - radius;
    edge.x = 0;
    edge.y = 1;
  }
}

// CSS's names for a corner's shape, each as the k of superellipse(k). A
// browser that knows `corner-shape` gives every shape that way when asked,
// by name or not.
const SHAPES = new Map([
  ["round", 1],
  ["squircle", 2],
  ["square", Infinity],
  ["bevel", 0],
  ["scoop", -1],
  ["notch", -Infinity],
]);

// How square the glass's corners are, as its `corner-shape` has them: the k of
// superellipse(k), 1 for round ones, which every corner is where the browser
// has no such property. One corner speaks for all four, as with the radius.
function squareness(style: CSSStyleDeclaration): number {
  const shape = style.getPropertyValue("corner-top-left-shape").trim();
  const named = SHAPES.get(shape);
  if (named !== undefined) return named;
  const k = /^superellipse\(\s*(.+?)\s*\)$/.exec(shape)?.[1];
  if (!k) return 1;
  if (k.endsWith("infinity")) return k.startsWith("-") ? -Infinity : Infinity;
  const value = parseFloat(k);
  return Number.isFinite(value) ? value : 1;
}

// From here up a corner is within a thousandth of its radius of square.
const SQUARE = 10;

/**
 * The glass's size, its corner radius, in px, and how square its corners
 * are, or null while it has no size. Corners less square than round ones, cut
 * straight across or scooped out, are taken as round.
 */
export function shapeOf(glass: HTMLElement, style: CSSStyleDeclaration = getComputedStyle(glass)): Shape | null {
  const width = glass.offsetWidth;
  const height = glass.offsetHeight;
  if (!width || !height) return null;
  const corner = style.borderTopLeftRadius;
  const k = squareness(style);
  // A square corner has no radius, whatever its border-radius says.
  const radius =
    k >= SQUARE
      ? 0
      : Math.min(width / 2, height / 2, corner.endsWith("%") ? (Math.min(width, height) * parseFloat(corner)) / 100 : parseFloat(corner) || 0);
  return k > 1 && radius > 0 ? { width, height, radius, exponent: 2 ** k } : { width, height, radius };
}
