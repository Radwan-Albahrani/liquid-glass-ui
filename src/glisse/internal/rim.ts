// The light along glass's rim and its edge line, painted as a picture the glass shows (styles.css): part of the glass's
// look from its first frame, so it's here, apart from the lenses, which load once something is pressed (see ../index.ts).
import { edgeOf, shapeOf, type Edge, type Shape } from "./shape";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// The light on glass's rim, as iOS 26.1 draws it on `.glassEffect()`,
// measured at 3x over flat grey: a line brightest at the very edge and gone
// 1.2px in, slightly bowed. A light from the top left lights the whole of
// the left side and top, and its reflection the right side and bottom; it
// fades out over the corners between, and is a little wider on the two
// corners it faces. Over 50% grey it lifts the glass 0.65 of the way to
// white on a light page and 0.3 on a dark one (0.13 over black). Part of
// that is the backdrop's own colour, which iOS lets through at the edge, so
// a rim of white alone reads harsher: --lg-rim-shine sets it at 0.3 on a
// light page and 0.13 on a dark one, iOS's white alone over black.
//
// Under the light it draws the glass's 0.5px --lg-edge line, which CSS would
// otherwise draw over it as an inset shadow (see styles.css).
const RIM_WIDTH = 1.22;
const EDGE_WIDTH = 0.5;

/** An sRGB colour, 0–255, with alpha 0–1. */
type Colour = readonly [number, number, number, number];

/** The rim's light, white, over its edge line, at `density` pixels to the px. */
export function rimMap(
  { width, height, radius, exponent = 2 }: Shape,
  shine: number,
  density: number,
  edge: Colour = [0, 0, 0, 0],
): { columns: number; rows: number; data: Uint8ClampedArray } {
  const columns = Math.max(1, Math.round(width * density));
  const rows = Math.max(1, Math.round(height * density));
  const data = new Uint8ClampedArray(columns * rows * 4);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const corner = clamp(radius, 0, Math.min(halfWidth, halfHeight));
  const half = 0.5 / density;
  const at: Edge = { distance: 0, x: 0, y: 0 };
  // The rim is a band along the edge, and the map is asked for as its glass
  // is first seen: the middle of each row, further in than the band, is
  // passed over unmeasured. Clear of the corners' arcs a point is as deep as
  // its nearer side is far.
  const band = 2 * RIM_WIDTH + 2 / density;
  for (let row = 0; row < rows; row++) {
    const y = ((row + 0.5) / rows) * height - halfHeight;
    const down = halfHeight - Math.abs(y);
    const inner = down > band ? halfWidth - Math.max(band, down < corner ? corner : 0) : 0;
    const from = inner > 0 ? Math.ceil(((halfWidth - inner) / width) * columns) : columns;
    const to = columns - from;
    for (let column = 0; column < columns; column++) {
      if (column === from && to > from) column = to;
      const x = ((column + 0.5) / columns) * width - halfWidth;
      edgeOf(x, y, halfWidth, halfHeight, corner, exponent, at);
      const depth = -at.distance;
      if (depth < -half || depth > 2 * RIM_WIDTH) continue;
      // The nearest edge's outward normal.
      const nx = Math.sign(x) * at.x;
      const ny = Math.sign(y) * at.y;
      // 1 along the lit sides, √2 on the corners they meet at, 0 on the others.
      const facing = Math.abs(nx + ny);
      const along = Math.max(0, depth) / (RIM_WIDTH * Math.sqrt(Math.max(1, facing)));
      // How much of the pixel the shape, and the edge line, cover.
      const cover = clamp((depth + half) * density, 0, 1);
      const lined = clamp((Math.min(EDGE_WIDTH, depth + half) - Math.max(0, depth - half)) * density, 0, 1);
      const light = along < 1 ? shine * Math.min(1, facing) ** 1.5 * (1 - along ** 1.5) * cover : 0;
      const line = edge[3] * lined * (1 - light);
      const alpha = light + line;
      if (alpha <= 0) continue;
      const i = (row * columns + column) * 4;
      for (let channel = 0; channel < 3; channel++) data[i + channel] = Math.round((255 * light + edge[channel]! * line) / alpha);
      data[i + 3] = Math.round(255 * alpha);
    }
  }
  return { columns, rows, data };
}

// A CSS colour as sRGB and alpha, by the canvas's own parsing.
function parseColour(context: CanvasRenderingContext2D, colour: string): Colour {
  context.fillStyle = "#0000";
  context.fillStyle = colour;
  const value = String(context.fillStyle);
  if (value.startsWith("#")) {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16));
    return [r!, g!, b!, 1];
  }
  const [r = 0, g = 0, b = 0, a = 1] = (value.match(/[\d.]+/g) ?? []).map(Number);
  return [r, g, b, a];
}

// The light on a rim lit along it (--lg-rim-lit: along), as macOS draws it on
// a field's `.glassEffect()`, measured at 1x over flat colours, light and
// dark. The top and bottom edges catch the light: a line brightest at the very
// edge and gone 1.2px in, with a soft glow inside it that is a fifth as bright
// 1.5px in and gone by 7px. Both fade out round a corner, and are gone where
// the edge stands upright; there the glass is shaded from outside instead,
// which styles.css draws as a shadow. --lg-rim-shine sets how bright the light is.
const GLOW = 0.31;
const GLOW_FALL = 2.1;
const GLOW_REACH = 7;

/** The light of a rim lit along its top and bottom, white, at `density` pixels to the px. */
export function alongRimMap(
  { width, height, radius, exponent = 2 }: Shape,
  shine: number,
  density: number,
): { columns: number; rows: number; data: Uint8ClampedArray } {
  const columns = Math.max(1, Math.round(width * density));
  const rows = Math.max(1, Math.round(height * density));
  const data = new Uint8ClampedArray(columns * rows * 4);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const corner = clamp(radius, 0, Math.min(halfWidth, halfHeight));
  const half = 0.5 / density;
  const at: Edge = { distance: 0, x: 0, y: 0 };
  // The light lies along the top and the bottom, and the map is asked for as
  // its glass is first seen: the rows between, further in than the light
  // reaches, are passed over unmeasured.
  const band = GLOW_REACH + 2 / density;
  for (let row = 0; row < rows; row++) {
    const y = ((row + 0.5) / rows) * height - halfHeight;
    if (halfHeight - Math.abs(y) > band) continue;
    for (let column = 0; column < columns; column++) {
      const x = ((column + 0.5) / columns) * width - halfWidth;
      edgeOf(x, y, halfWidth, halfHeight, corner, exponent, at);
      const depth = -at.distance;
      if (depth < -half || depth > GLOW_REACH) continue;
      // How far the nearest edge's outward normal points up or down: 1 where
      // the edge lies flat, under the light, and 0 where it stands upright.
      const facing = at.y;
      if (facing <= 0) continue;
      const inside = Math.max(0, depth);
      const along = inside / RIM_WIDTH;
      const line = along < 1 ? 1 - along ** 1.5 : 0;
      const glow = GLOW * Math.exp(-inside / GLOW_FALL) * (1 - inside / GLOW_REACH);
      // Dimmed by how much of the pixel the shape covers.
      const alpha = shine * facing ** 3 * Math.max(line, glow) * clamp((depth + half) * density, 0, 1);
      if (alpha <= 0) continue;
      const i = (row * columns + column) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * alpha);
    }
  }
  return { columns, rows, data };
}

const rims = new Map<string, string>();
let palette: CanvasRenderingContext2D | null | undefined;

// The rim's picture for a shape, as a data URL: drawn once, and kept for the
// next glass of that shape.
function rimPicture(shape: Shape, shine: number, edge: Colour | null, density: number): string | undefined {
  const key = [shape.width, shape.height, shape.radius, shape.exponent ?? 2, shine, edge ?? "along", density].join("|");
  let url = rims.get(key);
  if (!url) {
    const { columns, rows, data } = edge ? rimMap(shape, shine, density, edge) : alongRimMap(shape, shine, density);
    const canvas = document.createElement("canvas");
    canvas.width = columns;
    canvas.height = rows;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const image = context.createImageData(columns, rows);
    image.data.set(data);
    context.putImageData(image, 0, 0);
    url = canvas.toDataURL();
    if (rims.size > 256) rims.clear();
    rims.set(key, url);
  }
  return url;
}

// How far past a corner's arc its piece of the tile runs, as far as a rim lit
// along it glows where that's further, and how much of the straight side
// between two corners is stretched to fill the rest, in px.
const PAST = 3;
const BETWEEN = 2;

// The rim of glass: the corners of a small tile, with its straight sides
// stretched between them. The rim is the same all along a straight side, so
// this is the rim it would have drawn whole, without drawing and encoding a
// picture the size of the glass, which on a phone held up a sheet's opening
// by a third of a second. Glass with the same corners shares the tile, at any size.
function slicedRim(shape: Shape, shine: number, edge: Colour | null, density: number): string | undefined {
  const corner = clamp(shape.radius, 0, Math.min(shape.width, shape.height) / 2);
  // In whole px, so the pieces meet on whole pixels.
  const end = Math.ceil(corner + (edge ? PAST : GLOW_REACH));
  const most = 2 * end + BETWEEN;
  const wide = shape.width > most;
  const tall = shape.height > most;
  if (!wide && !tall) return rimPicture(shape, shine, edge, density);
  const tile = { ...shape, width: wide ? most : shape.width, height: tall ? most : shape.height, radius: corner };
  const picture = rimPicture(tile, shine, edge, density);
  if (!picture) return;
  // Along each axis: where each piece lies on the glass and its length, and where it starts on the tile and its length there.
  const along = (size: number, tiled: number, stretched: boolean): [at: number, length: number, from: number, of: number][] =>
    stretched
      ? [
          [0, end, 0, end],
          [end, size - 2 * end, end, BETWEEN],
          [size - end, end, tiled - end, end],
        ]
      : [[0, size, 0, tiled]];
  let pieces = "";
  for (const [x, width, fromX, ofX] of along(shape.width, tile.width, wide)) {
    for (const [y, height, fromY, ofY] of along(shape.height, tile.height, tall)) {
      pieces += `<svg x='${x}' y='${y}' width='${width}' height='${height}' viewBox='${fromX} ${fromY} ${ofX} ${ofY}' preserveAspectRatio='none'><use href='#tile'/></svg>`;
    }
  }
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='${shape.width}' height='${shape.height}'>` +
        `<defs><image id='tile' width='${tile.width}' height='${tile.height}' preserveAspectRatio='none' href='${picture}'/></defs>${pieces}</svg>`,
    )
  );
}

// The pictures loaded for a rim to change to, kept so that a theme come back
// to finds its own still loaded, and the rim each glass is waiting to take.
const loaded = new Map<string, HTMLImageElement>();
const awaited = new WeakMap<HTMLElement, string>();
const KEPT = 96;

// Outside Chromium a picture not yet used is loaded after the frame it's set
// in, and a rim changed to one is gone until it has: every rim on the page,
// for a few frames of a new theme. There the glass keeps the rim it has until
// the new one is ready to be painted.
function swapRim(element: HTMLElement, url: string): void {
  const swap = () => {
    if (awaited.get(element) !== url) return;
    awaited.delete(element);
    if (element.hasAttribute("data-rim")) element.style.setProperty("--lg-rim", `url("${url}")`);
  };
  awaited.set(element, url);
  // The rim it has already, as glass no theme recolours: nothing to wait for.
  if (element.style.getPropertyValue("--lg-rim") === `url("${url}")`) return swap();
  let picture = loaded.get(url);
  // Kept by when each was last asked for: a page goes back to the theme it left.
  loaded.delete(url);
  loaded.set(url, (picture ??= Object.assign(new Image(), { src: url })));
  if (loaded.size > KEPT) loaded.delete(loaded.keys().next().value!);
  if (picture.complete) return swap();
  (picture.decode?.() ?? Promise.reject()).then(swap, swap);
}

// Sets the glass's --lg-rim for its size, corners and page, and marks it
// data-rim, as its rim now draws its edge line. `moving` is glass whose size
// is changing from frame to frame; `kept` is glass whose rim is only changing
// colour, which keeps the one it has until the next can be painted.
export function paintRim(element: HTMLElement, moving = false, kept = false): void {
  const style = getComputedStyle(element);
  const shape = shapeOf(element, style);
  palette ??= document.createElement("canvas").getContext("2d");
  if (!shape || !palette) return;
  const tuned = parseFloat(style.getPropertyValue("--lg-rim-shine"));
  const shine = Number.isFinite(tuned) ? clamp(tuned, 0, 1) : 0.13;
  // A rim lit along it has its edge drawn outside it, by styles.css.
  const edge = style.getPropertyValue("--lg-rim-lit").trim() === "along" ? null : parseColour(palette, style.getPropertyValue("--lg-edge").trim() || "transparent");
  // A rim on its way from one size to another, drawn anew each frame, is drawn at 2x at most: it is gone by the next.
  const density = Math.min(devicePixelRatio || 1, moving ? 2 : 3);
  // In whole px while moving: a glass morphing would otherwise draw a new tile each frame, none of them met again.
  const sized = moving ? { ...shape, width: Math.round(shape.width), height: Math.round(shape.height), radius: Math.round(shape.radius) } : shape;
  const url = slicedRim(sized, shine, edge, density);
  if (!url) return;
  if (kept && element.hasAttribute("data-rim") && !refractsBackdrop()) return swapRim(element, url);
  awaited.delete(element);
  element.style.setProperty("--lg-rim", `url("${url}")`);
  element.setAttribute("data-rim", "");
}

// Glass that had no shape when its rim was to be painted, in a dialog yet to
// open or a panel yet to be shown, takes its rim as it's first laid out:
// left to when the page is next idle, it would be seen without one.
export function rimless(element: HTMLElement): void {
  if (!element.hasAttribute("data-rim")) paintRim(element);
}

/** Only Chromium applies SVG filters to the live backdrop. */
export const refractsBackdrop = (): boolean => /Chrom(?:e|ium)\//.test(navigator.userAgent);

/**
 * The glass this stands on, if it's inside one. Glass on glass has the glass under it behind it, not the page: it's
 * a faint layer on that (see styles.css), as a control in a panel is on a Mac. What opens over the page from inside
 * glass, as a menu's card, isn't on it.
 */
export function glassUnder(element: HTMLElement): HTMLElement | null {
  for (let at = element.parentElement; at; at = at.parentElement) {
    if (at.classList.contains("lg-glass")) return at;
    if (at.hasAttribute("popover") || at.matches("dialog, .lg-menu-card, .lg-combobox-card, .lg-context-menu-card")) return null;
  }
  return null;
}
