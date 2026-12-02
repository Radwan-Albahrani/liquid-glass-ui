// A menu's glass leaving its button the way iOS 26 does it: the button's glass draws in, falls away as a drop leaning
// back towards where it was, fills out into a capsule and squares up into the card last. The button's icon goes with
// it for a moment and is lost in it, and the items come into focus inside, clipped to it. The curves are Glisse's
// (github.com/0kzh/glisse, MIT), read off an iOS menu opening frame by frame; here they run from a button anywhere
// on the card's edge, not only its top corner.

/** A box in the card's own coordinates. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MorphFrame {
  /** The glass: its box, lean and (elliptical) corners. */
  surface: Box & { lean: number; radius: string; opacity: number };
  glyph: { transform: string; opacity: number; blur: number };
  content: { transform: string; clip: string; opacity: number; blur: number };
  /** The button under the card, which hands its glass over. */
  trigger: number;
}

// Against how far the spring has run, a twentieth at a time: how far the glass falls below the button (of the
// furthest it falls), how far its outer edge draws in, and how many degrees it leans.
const FALL = [0, 0.02, 0.07, 0.13, 0.21, 0.3, 0.38, 0.47, 0.56, 0.65, 0.73, 0.82, 0.89, 0.95, 0.99, 1, 0.98, 0.92, 0.78, 0.5, 0];
const INSET = [0, 0.07, 0.24, 0.46, 0.69, 0.88, 1, 0.98, 0.89, 0.8, 0.72, 0.64, 0.57, 0.52, 0.42, 0.31, 0.21, 0.1, 0, 0, 0];
const TILT = [0, 0.4, 0.8, 4.5, 9.5, 11.1, 10.1, 8.4, 6.8, 4.9, 2.9, 1.9, 1.1, 0.2, 0, 0, 0, 0, 0, 0, 0];
const LEAN = Math.max(...TILT);

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const curve = (points: number[], at: number) => {
  const index = Math.min(points.length - 2, Math.floor(at * (points.length - 1)));
  const a = points[index] ?? 0;
  return a + ((points[index + 1] ?? a) - a) * (at * (points.length - 1) - index);
};

/**
 * The frame at `progress` (0 = the button, 1 = the card) for a button at `from` inside a card `to` wide and tall,
 * whose corners are `radius`. `leaving` lets the items go early as it runs back, before the glass draws in.
 */
export function morphFrame(
  progress: number,
  from: Box,
  to: { w: number; h: number },
  radius: number,
  leaving = false,
): MorphFrame {
  const t = clamp(progress);
  // held by the card edge the button is at: its end or start, its top or (when the card opens upwards) its foot
  const trailing = from.x + from.w / 2 > to.w / 2;
  const up = from.y + from.h / 2 > to.h / 2;
  const side = (trailing ? 1 : -1) * (up ? -1 : 1);
  const drop = Math.min(1.85 * from.h, 0.3 * Math.max(0, to.h - from.h));

  // drawn in to two thirds before it grows
  const dip = t < 0.4 ? Math.sin((Math.PI * t) / 0.4) ** 2 : 0;
  const grown = clamp((t - 0.27) / 0.73) ** 1.45;
  const width = from.w * (1 - 0.32 * dip) + (to.w - from.w) * grown;
  const fall = drop * curve(FALL, t);
  // taller than it's wide while it falls, as far as the card's foot allows
  const tall = Math.min(width * (1 + 0.45 * clamp(t / 0.18) * clamp((0.9 - t) / 0.4)), to.h - fall);
  const height = Math.max(from.h * (1 - 0.2 * dip) + (to.h - from.h) * grown, tall);
  const inset = 0.41 * from.w * curve(INSET, t);
  const left = trailing ? lerp(from.x + from.w, to.w, grown) - inset - width : lerp(from.x, 0, grown) + inset;
  const top = up ? lerp(from.y + from.h, to.h, grown) - fall - height : lerp(from.y, 0, grown) + fall;
  const lean = side * curve(TILT, t);

  // a capsule whose corners tighten to the card's only as it lands; while it leans, a drop narrow at its head
  const round = Math.min(width, height) / 2;
  const corner = round + (radius - round) * clamp((t - 0.9) / 0.09) ** 2;
  const egg = curve(TILT, t) / LEAN;
  const head = corner + ((up ? 0.38 : 0.62) * height - corner) * egg;
  const foot = corner + ((up ? 0.62 : 0.38) * height - corner) * egg;
  const corners = (by: number) => `${corner / by}px / ${head / by}px ${head / by}px ${foot / by}px ${foot / by}px`;
  const x = left + width / 2;
  const y = top + height / 2;

  // the items are larger than the glass they're in until it is most of the card's width: laid out from the edge the
  // button is at, about the glass's middle, and clipped to it
  const scale = to.w ? Math.min(1, (1.3 * width) / to.w) : 1;
  const across = left + (width - to.w * scale) / 2;
  const start = up ? top + height - to.h * scale : top;
  const hidden = Math.max(0, to.h - height / scale);

  return {
    surface: { x: left, y: top, w: width, h: height, lean, radius: corners(1), opacity: clamp(t / 0.08) },
    glyph: {
      transform: `translate(${x - from.w / 2}px, ${y - from.h / 2}px) rotate(${lean}deg) scale(${width / from.w})`,
      opacity: 1 - clamp((t - 0.06) / 0.16),
      blur: 5 * clamp(t / 0.2),
    },
    content: {
      transform: `translate(${x}px, ${y}px) rotate(${lean}deg) translate(${across - x}px, ${start - y}px) scale(${scale})`,
      clip: `inset(${up ? hidden : 0}px ${to.w - (left + width - across) / scale}px ${up ? 0 : hidden}px ${(left - across) / scale}px round ${corners(scale)})`,
      opacity: leaving ? clamp((t - 0.55) / 0.45) : clamp((t - 0.3) / 0.4),
      blur: t < 0.3 ? 0 : 6 * (1 - grown),
    },
    trigger: 1 - clamp(t / 0.08),
  };
}
