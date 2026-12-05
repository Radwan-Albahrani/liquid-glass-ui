// The press of a Liquid Glass control, ported from Glisse's usePress (github.com/0kzh/glisse, MIT): it grows by a
// few points (15 under a finger, 6 under a mouse), stretches and follows a drag on a rubber band, lights up under
// the pointer and bounces back past its size on release. Here it runs on any element through a callback ref, and
// lights the glass layer inside the element, where Glisse's controls are their own glass.
import { createSpring, whenEngine, type Rehearsal } from '../glisse';

interface Feel {
  /** How many pixels the longer side grows while pressed. */
  grow: number;
  press: readonly [number, number];
  release: readonly [number, number];
}

// a mouse press stays subtle
const POINTER: Feel = { grow: 6, press: [417.6, 29.2], release: [230, 23.7] };
// a finger gets iOS 26's: it grows by about 15pt and bounces back past its size on release
const TOUCH: Feel = { grow: 15, press: [515, 27.3], release: [250, 11.8] };

const STEPS = 20;
// a key's press shows for at least this long (ms): Enter has done its work before the key is up
const HELD = 120;

/** Whether a drag stretches the pressed control: `--lg-press-stretch: none` on it or above keeps its shape. */
const stretches = (el: Element) => getComputedStyle(el).getPropertyValue('--lg-press-stretch').trim() !== 'none';

/** The glass layer the control holds, which lights up with the press. */
const layerOf = (el: HTMLElement) => el.querySelector<HTMLElement>(':scope > .lg-glass');

function mark(el: HTMLElement, on: boolean) {
  for (const target of [el, layerOf(el)]) {
    if (!target) continue;
    if (on) target.dataset.pressed = '';
    else delete target.dataset.pressed;
  }
}

/** Gives `el` the press. Returns the function that takes it away. */
export function attachPress(el: HTMLElement): () => void {
  const layer = layerOf(el);
  if (layer) layer.dataset.interactive = '';
  const value = [1, 1, 0, 0];
  const paint = () => {
    el.style.scale = `${value[0]} ${value[1]}`;
    el.style.translate = `${value[2]}px ${value[3]}px`;
  };
  const springs = value.map((initial, i) =>
    createSpring(initial, ...POINTER.release, (next) => {
      value[i] = next;
      paint();
    }),
  );

  let pointer: { id: number; x: number; y: number; box: DOMRect; feel: Feel; stretches: boolean } | null = null;

  const target = (next: number[], [stiffness, damping]: readonly [number, number]) => {
    springs.forEach((spring, i) => {
      spring.tune(stiffness, damping);
      spring.set(next[i] ?? 0);
    });
  };

  const track = (event: PointerEvent) => {
    if (!pointer) return;
    const { box, feel } = pointer;
    el.style.setProperty('--lg-x', `${((event.clientX - box.left) / box.width) * 100}%`);
    el.style.setProperty('--lg-y', `${((event.clientY - box.top) / box.height) * 100}%`);
    const { width, height } = box;
    const base = 1 + feel.grow / Math.max(width, height);
    const aspect = width / height;
    const dx = (event.clientX - pointer.x) / aspect;
    const dy = event.clientY - pointer.y;
    const length = Math.hypot(dx, dy);
    if (!length || !pointer.stretches) {
      target([base, base, 0, 0], feel.press);
      return;
    }
    const nx = dx / length;
    const ny = dy / length;
    const rubber = 1 - 1 / (1 + length / height / (5 * aspect));
    const stretch = 1 + (6 / height) * rubber * Math.abs(Math.abs(nx) - Math.abs(ny));
    const horizontal = Math.abs(nx) > Math.abs(ny);
    target(
      [
        base * (horizontal ? stretch : 1 / stretch),
        base * (horizontal ? 1 / stretch : stretch),
        nx * 8 * rubber,
        ny * 8 * rubber,
      ],
      feel.press,
    );
  };

  const move = (event: PointerEvent) => {
    if (event.pointerId === pointer?.id) track(event);
  };

  const end = (event?: PointerEvent) => {
    if (event && event.pointerId !== pointer?.id) return;
    const feel = pointer?.feel ?? POINTER;
    pointer = null;
    mark(el, false);
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
    target([1, 1, 0, 0], feel.release);
  };

  const disabled = () => el.matches(":disabled, [aria-disabled='true'], [data-disabled]");

  const down = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || pointer || disabled()) return;
    lift();
    pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      box: el.getBoundingClientRect(),
      feel: event.pointerType === 'mouse' ? POINTER : TOUCH,
      stretches: stretches(el),
    };
    mark(el, true);
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
    track(event);
  };

  // Enter and Space press it as a pointer does, from its middle
  let key: { key: string; since: number; timer: number } | null = null;

  const lift = () => {
    if (!key) return;
    clearTimeout(key.timer);
    key = null;
    removeEventListener('keyup', keyUp);
    if (pointer) return;
    mark(el, false);
    target([1, 1, 0, 0], POINTER.release);
  };

  const keyUp = (event?: KeyboardEvent) => {
    if (!key || (event && event.key !== key.key)) return;
    clearTimeout(key.timer);
    key.timer = window.setTimeout(lift, Math.max(0, HELD - (performance.now() - key.since)));
  };

  const keyDown = (event: KeyboardEvent) => {
    if (event.repeat || key || pointer || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.target !== el || disabled() || (event.key === ' ' && el.tagName === 'A')) return;
    el.style.setProperty('--lg-x', '50%');
    el.style.setProperty('--lg-y', '50%');
    mark(el, true);
    const box = el.getBoundingClientRect();
    const grown = 1 + POINTER.grow / Math.max(box.width, box.height, 1);
    target([grown, grown, 0, 0], POINTER.press);
    key = { key: event.key, since: performance.now(), timer: 0 };
    addEventListener('keyup', keyUp);
  };

  const reset = () => {
    end();
    lift();
  };

  // a first press is drawn ahead on a hidden copy, where the browser readies what a press is drawn with
  let copy: HTMLElement | null = null;
  let stopFrame: (() => void) | null = null;
  // the copy is laid over the control by absolute position, so an unpositioned control holds it while it's there
  let placed = false;
  const call = () => {
    stopFrame?.();
    copy?.remove();
    copy = null;
    if (placed) el.style.removeProperty('position');
    placed = false;
  };
  // the rehearsal comes with the rest of Glisse, once the page is used: the springs above are here before it
  let ready: Rehearsal | null = null;
  const unwait = whenEngine(({ rehearsing, quiet, unseen, understudy, idleFrame, kindOf }) => {
    ready = rehearsing(
      (done) => {
        if (quiet() || pointer || disabled() || unseen(el)) {
          done();
          return;
        }
        const { width, height } = el.getBoundingClientRect();
        const pulled = stretches(el);
        placed = getComputedStyle(el).position === 'static';
        if (placed) el.style.position = 'relative';
        copy = understudy(el);
        mark(copy, true);
        copy.style.setProperty('--lg-x', '50%');
        copy.style.setProperty('--lg-y', '50%');
        let step = 0;
        stopFrame = idleFrame(function next() {
          if (!copy) return;
          if (step === STEPS) {
            call();
            done(true);
            return;
          }
          const amount = ++step / STEPS;
          const grown = 1 + (POINTER.grow / Math.max(width, height, 1)) * Math.min(1, 2 * amount);
          const pull = pulled ? Math.max(0, 2 * amount - 1) : 0;
          const stretch = 1 + (3 / Math.max(height, 1)) * pull;
          copy.style.scale = `${grown * stretch} ${grown / stretch}`;
          copy.style.translate = `${4.5 * pull}px 0px`;
          stopFrame = idleFrame(next);
        });
      },
      call,
      () => `press|${kindOf(el)}`,
      el,
    );
  });
  // a control that was disabled rehearses once it no longer is
  const enabled = new MutationObserver(() => {
    if (!disabled()) ready?.retry();
  });
  enabled.observe(el, { attributeFilter: ['disabled', 'data-disabled'] });
  // still pressed when the focus leaves, it's let go: the key comes up somewhere else
  const leave = () => {
    keyUp();
  };

  el.addEventListener('pointerdown', down);
  el.addEventListener('keydown', keyDown);
  el.addEventListener('focusout', leave);
  addEventListener('blur', reset);
  return () => {
    end();
    lift();
    unwait();
    ready?.();
    enabled.disconnect();
    for (const spring of springs) spring.stop();
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('keydown', keyDown);
    el.removeEventListener('focusout', leave);
    removeEventListener('blur', reset);
    el.style.removeProperty('scale');
    el.style.removeProperty('translate');
    if (layer) delete layer.dataset.interactive;
  };
}

/** A callback ref that gives its element the press: stable, so it attaches once. */
export const pressRef = (el: HTMLElement | null) => (el ? attachPress(el) : undefined);
