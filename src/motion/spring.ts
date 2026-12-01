// A damped spring solved in closed form, so a frame's step is exact at any frame rate and a new target keeps the
// velocity it had. One shared requestAnimationFrame loop drives every spring on the page.

export interface SpringConfig {
  stiffness: number;
  damping: number;
  mass?: number;
}

/** The way iOS names a spring: `response` is the period in seconds of the undamped spring, `dampingRatio` 1 is critical. */
export function fromResponse(response: number, dampingRatio: number, mass = 1): Required<SpringConfig> {
  const omega = (2 * Math.PI) / response;
  return { stiffness: omega * omega * mass, damping: 2 * dampingRatio * omega * mass, mass };
}

export interface SpringState {
  value: number;
  velocity: number;
}

/** Moves `state` toward `target` by `dt` seconds along the exact solution of m·x'' + c·x' + k·x = 0. */
export function advance(state: SpringState, target: number, config: SpringConfig, dt: number): SpringState {
  const m = config.mass ?? 1;
  const k = config.stiffness / m;
  const half = config.damping / m / 2;
  const x = state.value - target;
  const v = state.velocity;
  const discriminant = half * half - k;
  if (Math.abs(discriminant) < 1e-6) {
    const decay = Math.exp(-half * dt);
    const b = v + half * x;
    return { value: target + decay * (x + b * dt), velocity: decay * (v - half * b * dt) };
  }
  if (discriminant > 0) {
    const root = Math.sqrt(discriminant);
    const r1 = -half + root;
    const r2 = -half - root;
    const a = (v - r2 * x) / (r1 - r2);
    const b = x - a;
    return {
      value: target + a * Math.exp(r1 * dt) + b * Math.exp(r2 * dt),
      velocity: a * r1 * Math.exp(r1 * dt) + b * r2 * Math.exp(r2 * dt),
    };
  }
  const omega = Math.sqrt(-discriminant);
  const decay = Math.exp(-half * dt);
  const cos = Math.cos(omega * dt);
  const sin = Math.sin(omega * dt);
  return {
    value: target + decay * (x * cos + ((v + half * x) / omega) * sin),
    velocity: decay * (v * cos - ((half * v + k * x) / omega) * sin),
  };
}

/** Whether a spring this far from rest, at this speed, is close enough to stop: well under a pixel at 3x. */
export const settled = (distance: number, velocity: number, scale = 1) =>
  Math.abs(distance) < 0.01 * scale && Math.abs(velocity) < 0.05 * scale;

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Spring {
  readonly value: number;
  readonly velocity: number;
  readonly target: number;
  readonly moving: boolean;
  /** Springs to `target` from wherever it is, keeping its speed. `instant` (or reduced motion) jumps there. */
  set: (target: number, options?: { instant?: boolean; velocity?: number }) => void;
  /** Swaps the spring it runs on mid-flight, without losing position or speed. */
  tune: (config: SpringConfig) => void;
  stop: () => void;
}

interface Running {
  state: SpringState;
  target: number;
  config: SpringConfig;
  scale: number;
  paint: (value: number) => void;
}

const running = new Set<Running>();
const done = new Set<Running>();
let frame = 0;
let last = 0;

function tick(time: number) {
  frame = 0;
  const dt = Math.min(0.064, Math.max(0, (time - last) / 1000));
  last = time;
  for (const s of running) {
    s.state = advance(s.state, s.target, s.config, dt);
    if (settled(s.state.value - s.target, s.state.velocity, s.scale)) {
      s.state = { value: s.target, velocity: 0 };
      running.delete(s);
      done.add(s);
    }
  }
  // paint after every spring moved, so springs that feed one transform are read in step
  for (const s of [...running, ...done]) s.paint(s.state.value);
  done.clear();
  if (running.size) frame = requestAnimationFrame(tick);
}

function start(s: Running) {
  running.add(s);
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

/** `scale` is the unit of `value` that counts as "close": 1 for pixels, 0.01 for a 0..1 progress. */
export function createSpring(value: number, config: SpringConfig, paint: (value: number) => void, scale = 1): Spring {
  const s: Running = { state: { value, velocity: 0 }, target: value, config, scale, paint };
  return {
    get value() {
      return s.state.value;
    },
    get velocity() {
      return s.state.velocity;
    },
    get target() {
      return s.target;
    },
    get moving() {
      return running.has(s);
    },
    set(target, options = {}) {
      s.target = target;
      if (options.velocity !== undefined) s.state = { ...s.state, velocity: options.velocity };
      if (options.instant || reducedMotion() || document.hidden) {
        s.state = { value: target, velocity: 0 };
        running.delete(s);
        if (frame) done.add(s);
        else paint(target);
        return;
      }
      if (settled(s.state.value - target, s.state.velocity, scale)) {
        s.state = { value: target, velocity: 0 };
        if (frame) done.add(s);
        else paint(target);
        return;
      }
      start(s);
    },
    tune(next) {
      s.config = next;
    },
    stop() {
      running.delete(s);
    },
  };
}

/**
 * The spring as a CSS `linear()` easing and its duration, for transitions the browser runs off the main thread
 * (popups entering and leaving, toasts). From rest at 0 to 1; overshoot shows as values above 1.
 */
export function springEasing(config: SpringConfig, points = 40): { easing: string; duration: number } {
  const rest: SpringState = { value: 0, velocity: 0 };
  const at = (t: number) => advance(rest, 1, config, t);
  // the last moment it is still visibly moving: within 0.2% of the end and slow
  let end = 0.05;
  for (let t = 3; t > 0.05; t -= 1 / 240) {
    const s = at(t);
    if (Math.abs(s.value - 1) > 0.002 || Math.abs(s.velocity) > 0.02) {
      end = t;
      break;
    }
  }
  const out: string[] = [];
  for (let i = 0; i <= points; i++) {
    const v = i === points ? 1 : at((i / points) * end).value;
    out.push(String(Math.round(v * 1000) / 1000));
  }
  return { easing: `linear(${out.join(', ')})`, duration: Math.round(end * 1000) };
}
