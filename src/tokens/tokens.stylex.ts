import * as stylex from '@stylexjs/stylex';

/**
 * Liquid Glass tokens. Every colour is light-dark(light, dark): the document's color-scheme picks one, so
 * `color-scheme: dark` (or data-theme, see Theme.tsx) switches the whole kit. Override any of them with
 * stylex.createTheme(colors, {...}).
 *
 * Content (cards, rows, fields) is solid. Glass is only for what floats over content: bars, circles, the
 * segmented control, menus, sheets, toasts.
 */
export const colors = stylex.defineVars({
  bg: 'light-dark(#f2f2f7, #0e0e11)',
  panel: 'light-dark(#ffffff, #1c1c1f)',
  raised: 'light-dark(#ffffff, #2a2a2e)',
  sunk: 'light-dark(#e8e8ed, #08080a)',
  hover: 'light-dark(rgb(0 0 0 / 0.045), rgb(255 255 255 / 0.07))',
  press: 'light-dark(rgb(0 0 0 / 0.08), rgb(255 255 255 / 0.12))',
  fg: 'light-dark(#111114, #f5f5f7)',
  muted: 'light-dark(#55555d, #a8a8b1)',
  faint: 'light-dark(#6b6b73, #8d8d96)',
  line: 'light-dark(#dcdce2, #333338)',
  line2: 'light-dark(#c6c6cd, #45454b)',
  accent: 'light-dark(#0060c7, #5aabff)',
  accentFill: 'light-dark(#0062cc, #0a6cd6)',
  onAccent: '#ffffff',
  accentSoft: 'light-dark(#e3eefc, #102438)',
  ok: 'light-dark(#17773a, #4fd27a)',
  okSoft: 'light-dark(#e0f3e6, #11291a)',
  warn: 'light-dark(#935600, #ffb84d)',
  warnSoft: 'light-dark(#fbeed8, #2f2210)',
  bad: 'light-dark(#c2251c, #ff7066)',
  badSoft: 'light-dark(#fbe3e1, #351614)',
  badFill: 'light-dark(#d1281f, #d93a30)',
  info: 'light-dark(#4b47c8, #aaa8ff)',
  infoSoft: 'light-dark(#e9e8fb, #1d1c38)',
  idleSoft: 'light-dark(#ececf0, #26262a)',
  // tile fills behind a white glyph (3:1 or more): a tone's tile, and the neutral one most tiles are
  okFill: 'light-dark(#1f8a3b, #248a3d)',
  warnFill: 'light-dark(#b86200, #b86e00)',
  infoFill: 'light-dark(#5452cf, #5e5ce6)',
  tileFill: 'light-dark(#8a8a90, #636368)',
  // the hairline between rows of a group, iOS's separator
  separator: 'light-dark(rgb(60 60 67 / 0.22), rgb(84 84 88 / 0.6))',
  scrim: 'light-dark(rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.5))',
  shadow: 'light-dark(0 1px 2px rgb(0 0 0 / 0.05), none)',
  focus: 'light-dark(#0060c7, #5aabff)',
});

/**
 * The glass material. Tints are the contrast floor from the worst case (no blur, pure black or white behind):
 * `tint` (≥ .72) behind plain labels and icons, `thick` (≥ .82) behind muted or accent text.
 */
export const glass = stylex.defineVars({
  tint: 'light-dark(rgb(250 250 252 / 0.74), rgb(32 32 36 / 0.74))',
  thick: 'light-dark(rgb(250 250 252 / 0.86), rgb(30 30 34 / 0.86))',
  // a pressed or hovered control's glass: lit, as Glisse's field glass is when active
  active: 'light-dark(rgb(232 232 237 / 0.86), rgb(58 58 64 / 0.78))',
  solid: 'light-dark(#fafafc, #232327)',
  fg: 'light-dark(#0b0b0d, #f7f7f9)',
  muted: 'light-dark(#44444b, #c6c6ce)',
  accent: 'light-dark(#0056b3, #6db6ff)',
  bad: 'light-dark(#b3221a, #ff9a92)',
  // iOS 27: a darkened outer edge that parts glass from content, and a bright lip along the top
  edge: 'light-dark(rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.55))',
  solidEdge: 'light-dark(rgb(0 0 0 / 0.3), rgb(255 255 255 / 0.35))',
  lip: 'light-dark(rgb(255 255 255 / 0.85), rgb(255 255 255 / 0.16))',
  shadow: 'light-dark(0 8px 28px rgb(0 0 0 / 0.12), 0 10px 32px rgb(0 0 0 / 0.5))',
  liftShadow: 'light-dark(0 16px 44px rgb(0 0 0 / 0.18), 0 18px 48px rgb(0 0 0 / 0.6))',
  // the selected segment: an opaque thumb at rest, a clear lens while it moves
  thumb: 'light-dark(#ffffff, rgb(255 255 255 / 0.2))',
  thumbShadow: 'light-dark(0 2px 8px rgb(0 0 0 / 0.12), none)',
  lens: 'light-dark(rgb(255 255 255 / 0.28), rgb(255 255 255 / 0.1))',
  lensRim: 'light-dark(rgb(255 255 255 / 0.95), rgb(255 255 255 / 0.45))',
  track: 'light-dark(rgb(118 118 128 / 0.12), rgb(118 118 128 / 0.24))',
  highlight: 'light-dark(rgb(0 0 0 / 0.07), rgb(255 255 255 / 0.13))',
  separator: 'light-dark(rgb(60 60 67 / 0.2), rgb(235 235 245 / 0.16))',
  blur: '12px',
  thickBlur: '36px',
  saturate: '1.8',
});

export const space = stylex.defineVars({
  xxs: '2px',
  xs: '4px',
  sm: '6px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  xxl: '20px',
  xxxl: '24px',
  huge: '32px',
  // the touch target, and the room a bar takes
  giant: '44px',
});

export const radius = stylex.defineVars({
  // an icon tile
  tile: '7px',
  xs: '6px',
  sm: '10px',
  md: '14px',
  lg: '20px',
  menu: '24px',
  sheet: '34px',
  pill: '999px',
});

/** The iOS type ramp. */
export const text = stylex.defineVars({
  caption: '12px',
  footnote: '13px',
  subhead: '15px',
  body: '17px',
  title3: '20px',
  title2: '22px',
  title1: '28px',
  large: '34px',
});

export const font = stylex.defineVars({
  sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI Variable Text", "Segoe UI", Inter, Roboto, system-ui, sans-serif',
  display:
    '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI Variable Display", "Segoe UI", Inter, Roboto, system-ui, sans-serif',
  mono: 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace',
});

export const media = stylex.defineConsts({
  desktop: '@media (min-width: 900px)',
  phone: '@media (max-width: 899.98px)',
  still: '@media (prefers-reduced-motion: reduce)',
  contrast: '@media (prefers-contrast: more)',
  clear: '@media (prefers-reduced-transparency: reduce)',
  coarse: '@media (pointer: coarse)',
  hover: '@media (hover: hover)',
});

// defineVars can't read the consts above: the same queries, as literals
const DESKTOP = '@media (min-width: 900px)';
const STILL = '@media (prefers-reduced-motion: reduce)';

/** Sizes that make a control touchable and a list readable, a phone's first; a desktop is denser. */
export const size = stylex.defineVars({
  touch: { default: '44px', [DESKTOP]: '32px' },
  // a row of one line, and of a title over a subtitle
  row: { default: '46px', [DESKTOP]: '36px' },
  rowTwo: { default: '64px', [DESKTOP]: '52px' },
  tile: { default: '29px', [DESKTOP]: '24px' },
  avatar: { default: '36px', [DESKTOP]: '30px' },
  // where a row's text starts past a 29px tile, so its hairline starts there too
  inset: { default: '57px', [DESKTOP]: '48px' },
});

/** The type scale by role: iOS sizes on a phone, a denser step on a desktop. */
export const type = stylex.defineVars({
  largeTitle: { default: '34px', [DESKTOP]: '28px' },
  title: { default: '22px', [DESKTOP]: '20px' },
  section: { default: '20px', [DESKTOP]: '17px' },
  headline: { default: '17px', [DESKTOP]: '14px' },
  body: { default: '17px', [DESKTOP]: '14px' },
  subhead: { default: '15px', [DESKTOP]: '13px' },
  groupHeader: { default: '13px', [DESKTOP]: '11.5px' },
  footnote: { default: '13px', [DESKTOP]: '12px' },
});

/** How long a CSS transition takes; nothing moves under reduced motion. Springs are in motion/presets.ts. */
export const duration = stylex.defineVars({
  quick: { default: '120ms', [STILL]: '0s' },
  base: { default: '200ms', [STILL]: '0s' },
  slow: { default: '320ms', [STILL]: '0s' },
});

/** What sits over what. Content is 0; at most three glass surfaces are on screen at once (see DESIGN.md). */
export const layer = stylex.defineConsts({
  edge: 15,
  bar: 20,
  float: 30,
  sheet: 40,
  palette: 50,
  toast: 60,
});
