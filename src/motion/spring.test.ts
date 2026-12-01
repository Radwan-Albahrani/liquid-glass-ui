import { describe, expect, it } from 'vitest';
const tokens = String(
  Object.values(import.meta.glob('../tokens/motion.stylex.ts', { query: '?raw', import: 'default', eager: true }))[0],
);
import { cssSprings, springs } from './presets';
import { advance, fromResponse, springEasing, type SpringConfig, type SpringState } from './spring';

// the same spring stepped by brute-force semi-implicit Euler, as a reference
function integrate(state: SpringState, target: number, c: SpringConfig, t: number): SpringState {
  const m = c.mass ?? 1;
  let { value, velocity } = state;
  const dt = 1e-5;
  for (let i = 0; i < t / dt; i++) {
    velocity += ((-c.stiffness * (value - target) - c.damping * velocity) / m) * dt;
    value += velocity * dt;
  }
  return { value, velocity };
}

describe('advance', () => {
  const cases: [string, SpringConfig][] = [
    ['underdamped', fromResponse(0.4, 0.6)],
    ['critical', fromResponse(0.4, 1)],
    ['overdamped', fromResponse(0.4, 1.6)],
    ['heavy', { stiffness: 300, damping: 20, mass: 3 }],
  ];
  it.each(cases)('matches a numerical solution when %s', (_, config) => {
    const start = { value: 0, velocity: 400 };
    const exact = advance(start, 100, config, 0.12);
    const numeric = integrate(start, 100, config, 0.12);
    expect(exact.value).toBeCloseTo(numeric.value, 1);
    expect(exact.velocity).toBeCloseTo(numeric.velocity, -1);
  });

  it('is the same in one step or many, so the frame rate does not change the motion', () => {
    const config = springs.lead;
    const once = advance({ value: 0, velocity: 0 }, 1, config, 0.2);
    let many: SpringState = { value: 0, velocity: 0 };
    for (let i = 0; i < 24; i++) many = advance(many, 1, config, 0.2 / 24);
    expect(many.value).toBeCloseTo(once.value, 10);
    expect(many.velocity).toBeCloseTo(once.velocity, 8);
  });

  it('keeps its speed when the target changes mid-flight', () => {
    const mid = advance({ value: 0, velocity: 0 }, 100, springs.lead, 0.05);
    const retargeted = advance(mid, -50, springs.lead, 1e-6);
    expect(retargeted.velocity).toBeCloseTo(mid.velocity, 0);
    expect(retargeted.value).toBeCloseTo(mid.value, 2);
  });
});

describe('fromResponse', () => {
  it('turns a response and damping ratio into stiffness and damping', () => {
    const c = fromResponse(0.5, 1);
    expect(Math.sqrt(c.stiffness)).toBeCloseTo((2 * Math.PI) / 0.5);
    expect(c.damping / (2 * Math.sqrt(c.stiffness))).toBeCloseTo(1);
  });
});

describe('springEasing', () => {
  it('overshoots only when underdamped and always ends at 1', () => {
    const bouncy = springEasing(springs.pop);
    const flat = springEasing(springs.dismiss);
    const peak = (e: string) => Math.max(...e.slice(7, -1).split(', ').map(Number));
    expect(peak(bouncy.easing)).toBeGreaterThan(1.01);
    expect(peak(flat.easing)).toBeLessThanOrEqual(1);
    expect(bouncy.easing.endsWith(', 1)')).toBe(true);
    expect(flat.duration).toBeLessThan(bouncy.duration);
  });

  it('agrees with the easings written into the motion tokens', () => {
    const flat = tokens.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/, \)/g, ')');
    for (const name of cssSprings) {
      const { easing, duration } = springEasing(springs[name]);
      expect(flat).toContain(`${name}: '${easing}'`);
      expect(flat).toContain(`${name}Ms: '${duration}ms'`);
    }
  });
});
