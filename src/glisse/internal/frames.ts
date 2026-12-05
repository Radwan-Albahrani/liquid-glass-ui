// The frames glass that follows what's under it by looking runs in (drawn.ts, optics.ts, refraction.ts): only while
// the page may be changing (its DOM, size, scroll, input, fonts, pictures, or an animation moving glass or what's under it).

/** Frames run after the last change, for what it set off: a transition starts on the next frame, layout settles. */
const QUIET = 4;

/** Marks a popup laid over the page (a menu, a select, a popover, a tooltip): what changes or animates in it moves nothing under glass. */
export const ASIDE = "data-glisse-aside";

/** Whether `node` is in a popover inside `content`: drawn in the top layer (a sheet, a dialog), never under its glass. */
export function inPopover(node: Element | null | undefined, content: Element): boolean {
  const popover = node?.closest("[popover]");
  return !!popover && popover !== content && content.contains(popover);
}

const loops = new Set<(frame: number) => void>();
const busy = new Set<() => boolean>();
const woken = new Set<() => void>();
let frame = 0;
let ticking = 0;
let quiet = 0;

/** Glass, and content glass stands over, whose animations keep the frames going. */
const watched = new Map<Element, { glass: number; content: number }>();

/** Starts the frames, or keeps them going: something may have changed. */
export function wake(): void {
  quiet = 0;
  if (ticking || !loops.size) return;
  ticking = requestAnimationFrame(tick);
  for (const then of [...woken]) then();
  woken.clear();
}

/** Whether the frames are running. */
export const awake = (): boolean => ticking !== 0;

/** Calls `then` once, the next time the frames start. */
export function onWake(then: () => void): void {
  woken.add(then);
}

/** Runs `run` each frame the page may be changing in; `still` says whether it's changing by itself (a video). */
export function eachFrame(run: (frame: number) => void, still?: () => boolean): () => void {
  if (!loops.size) listen(true);
  loops.add(run);
  if (still) busy.add(still);
  wake();
  return () => {
    loops.delete(run);
    if (still) busy.delete(still);
    if (loops.size) return;
    listen(false);
    cancelAnimationFrame(ticking);
    ticking = 0;
  };
}

/** Keeps the frames going while an animation moves `element`: glass, or `content` glass stands over. */
export function watch(element: Element, as: "glass" | "content"): () => void {
  const counts = watched.get(element) ?? { glass: 0, content: 0 };
  counts[as]++;
  watched.set(element, counts);
  return () => {
    counts[as]--;
    if (!counts.glass && !counts.content) watched.delete(element);
  };
}

function tick(): void {
  frame++;
  quiet++;
  for (const run of [...loops]) run(frame);
  if ([...busy].some((still) => still()) || animating()) quiet = 0;
  ticking = loops.size && quiet < QUIET ? requestAnimationFrame(tick) : 0;
}

// What an animation changes that leaves boxes where they are, and what moves only the element it's on.
const PAINTED = /^(offset|computedOffset|easing|composite|opacity|color|visibility|background\w*|boxShadow|filter|outline\w*|fill|stroke|textDecoration\w*|caretColor)$/;
const MOVED = /^(transform|translate|rotate|scale)$/;
const kinds = new WeakMap<Animation, "painted" | "moved" | "laid">();

function kindOf(animation: Animation, effect: KeyframeEffect): "painted" | "moved" | "laid" {
  let kind = kinds.get(animation);
  if (kind) return kind;
  const names = new Set(effect.getKeyframes().flatMap((key) => Object.keys(key)));
  kind = "painted";
  for (const name of names) {
    if (PAINTED.test(name)) continue;
    if (!MOVED.test(name)) {
      kind = "laid";
      break;
    }
    kind = "moved";
  }
  kinds.set(animation, kind);
  return kind;
}

// Whether a running animation moves glass, or what's under glass: one on glass or around it, on content or around
// it, or in content laying it out again, or moving something in it near glass. A spinner far from any glass isn't.
function animating(): boolean {
  if (!watched.size || !document.getAnimations) return false;
  let near: DOMRect[] | null = null;
  for (const animation of document.getAnimations()) {
    if (animation.playState !== "running") continue;
    const effect = animation.effect as KeyframeEffect | null;
    const target = effect?.target;
    if (!target || effect.pseudoElement || target.closest(`[${ASIDE}]`)) continue;
    const kind = kindOf(animation, effect);
    for (const [element, counts] of watched) {
      if (target === element || target.contains(element)) return true;
      if (!counts.content || kind === "painted" || !element.contains(target) || inPopover(target, element)) continue;
      if (kind === "laid") return true;
      near ??= [...watched].filter(([, c]) => c.glass).map(([glass]) => glass.getBoundingClientRect());
      const box = target.getBoundingClientRect();
      if (near.some((at) => box.left < at.right + 48 && box.right > at.left - 48 && box.top < at.bottom + 48 && box.bottom > at.top - 48)) return true;
    }
  }
  return false;
}

// What changes the page without its DOM changing, or before it does.
const EVENTS = [
  "scroll",
  "resize",
  "wheel",
  "touchstart",
  "touchmove",
  "touchend",
  "pointerdown",
  "pointerup",
  "pointercancel",
  "pointerover",
  "pointerout",
  "focusin",
  "focusout",
  "input",
  "change",
  "keydown",
  "keyup",
  "transitionrun",
  "transitionend",
  "transitioncancel",
  "animationstart",
  "animationend",
  "animationcancel",
  "load",
  "play",
  "seeked",
  "loadeddata",
];

let changes: MutationObserver | undefined;
let scheme: MediaQueryList | undefined;

// Changes inside the canvases drawn glass keeps aren't the page's, nor those inside a popup laid over the page
// (`data-glisse-aside`, a menu morphing open), which move nothing under other glass.
const ours = (record: MutationRecord) => {
  const at = record.target instanceof Element ? record.target : record.target.parentElement;
  return !!at?.closest(`.lg-drawn, [${ASIDE}]`);
};

// An event, unless it happened in such a popup: a press on a menu item, its own transitions.
const stirred = (event: Event) => {
  if (!(event.target instanceof Element && event.target.closest(`[${ASIDE}]`))) wake();
};

function listen(on: boolean): void {
  if (typeof window === "undefined") return;
  const targets: (EventTarget | null | undefined)[] = [window.visualViewport, document.fonts, (scheme ??= matchMedia("(prefers-color-scheme: dark)"))];
  const names = ["resize", "scroll", "loadingdone", "change"];
  if (on) {
    for (const name of EVENTS) window.addEventListener(name, stirred, { capture: true, passive: true });
    for (const target of targets) for (const name of names) target?.addEventListener?.(name, wake);
    changes = new MutationObserver((records) => {
      if (!records.every(ours)) wake();
    });
    changes.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  } else {
    for (const name of EVENTS) window.removeEventListener(name, stirred, { capture: true });
    for (const target of targets) for (const name of names) target?.removeEventListener?.(name, wake);
    changes?.disconnect();
    changes = undefined;
  }
}
