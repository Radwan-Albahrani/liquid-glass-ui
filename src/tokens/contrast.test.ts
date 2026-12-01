import { describe, expect, it } from 'vitest';
const source = String(
  Object.values(import.meta.glob('./tokens.stylex.ts', { query: '?raw', import: 'default', eager: true }))[0],
);

// WCAG contrast of the tokens as written, in both themes. Glass text is checked in the worst case: no blur, the
// tint over pure black (light theme) or pure white (dark theme).
type RGB = [number, number, number];

function token(group: string, name: string): [string, string] {
  const block = source.slice(source.indexOf(`export const ${group}`));
  const match = new RegExp(`\\n  ${name}: '(?:light-dark\\((.+?), (#\\w+|rgb\\(.+?\\))\\)|(#[0-9a-f]+))'`).exec(block);
  if (!match) throw new Error(`no token ${group}.${name}`);
  return match[3] ? [match[3], match[3]] : [match[1] ?? '', match[2] ?? ''];
}

function parse(color: string): { rgb: RGB; a: number } {
  if (color.startsWith('#')) {
    const n = Number.parseInt(color.slice(1), 16);
    return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], a: 1 };
  }
  const m = /rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)/.exec(color);
  if (!m) throw new Error(`can't parse ${color}`);
  return { rgb: [Number(m[1]), Number(m[2]), Number(m[3])], a: m[4] ? Number(m[4]) : 1 };
}

const over = (top: string, under: RGB): RGB => {
  const { rgb, a } = parse(top);
  return rgb.map((c, i) => c * a + (under[i] ?? 0) * (1 - a)) as RGB;
};

const luminance = (rgb: RGB) => {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const ratio = (a: RGB, b: RGB) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const themes = [0, 1] as const;
const label = (t: number) => (t ? 'dark' : 'light');
const ink = (group: string, name: string, t: 0 | 1) => parse(token(group, name)[t]).rgb;
/** The pairs under 4.5:1, named, so a failure says which. */
const below = (pairs: [string, RGB, RGB][]) =>
  pairs.map(([what, a, b]) => `${what}: ${ratio(a, b).toFixed(2)}`).filter((_, i) => ratio(pairs[i]![1], pairs[i]![2]) < 4.5);

describe('glass text, with the worst backdrop behind it', () => {
  const worst = (t: number): RGB => (t ? [255, 255, 255] : [0, 0, 0]);

  it.each(themes)('labels on regular glass reach 4.5:1 (theme %i)', (t) => {
    const face = over(token('glass', 'tint')[t], worst(t));
    expect(below([[label(t), ink('glass', 'fg', t), face]])).toEqual([]);
  });

  it.each(themes)('muted, accent and destructive text on thick glass reach 4.5:1 (theme %i)', (t) => {
    const face = over(token('glass', 'thick')[t], worst(t));
    const inks = ['fg', 'muted', 'accent', 'bad'].map((name): [string, RGB, RGB] => [
      `${name} ${label(t)}`,
      ink('glass', name, t),
      face,
    ]);
    expect(below(inks)).toEqual([]);
  });

  it('keeps the tint floors: .72 regular, .82 thick', () => {
    for (const t of themes) {
      expect(parse(token('glass', 'tint')[t]).a).toBeGreaterThanOrEqual(0.72);
      expect(parse(token('glass', 'thick')[t]).a).toBeGreaterThanOrEqual(0.82);
    }
  });
});

describe('content text', () => {
  it.each(themes)('reads at 4.5:1 on the page and on panels (theme %i)', (t) => {
    const pairs = ['bg', 'panel'].flatMap((surface) =>
      ['fg', 'muted', 'faint', 'accent', 'ok', 'warn', 'bad', 'info'].map((name): [string, RGB, RGB] => [
        `${name} on ${surface} ${label(t)}`,
        ink('colors', name, t),
        ink('colors', surface, t),
      ]),
    );
    expect(below(pairs)).toEqual([]);
  });

  it.each(themes)('reads on its own tint, and white reads on fills (theme %i)', (t) => {
    const tints = [
      ['ok', 'okSoft'],
      ['warn', 'warnSoft'],
      ['bad', 'badSoft'],
      ['info', 'infoSoft'],
      ['accent', 'accentSoft'],
      ['muted', 'idleSoft'],
    ].map(([fg = '', soft = '']): [string, RGB, RGB] => [
      `${fg} on ${soft} ${label(t)}`,
      ink('colors', fg, t),
      ink('colors', soft, t),
    ]);
    const fills = ['accentFill', 'badFill'].map((fill): [string, RGB, RGB] => [
      `white on ${fill} ${label(t)}`,
      [255, 255, 255],
      ink('colors', fill, t),
    ]);
    expect(below([...tints, ...fills])).toEqual([]);
  });
});
