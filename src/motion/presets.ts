import { fromResponse } from './spring';

/** Every spring in the kit. Response is the period in seconds; a damping ratio under 1 overshoots. */
export const springs = {
  // a selection pill's leading edge: quick, so the pill stretches toward where it goes
  lead: fromResponse(0.26, 0.8),
  // its trailing edge: slower, so it catches up and the pill contracts as it lands
  trail: fromResponse(0.42, 0.86),
  // the pill's height and the other axis
  cross: fromResponse(0.32, 0.9),
  // the pill lifting into a lens while it travels or is pressed
  lift: fromResponse(0.3, 0.7),
  // a menu's highlight gliding between items under the finger
  glide: fromResponse(0.2, 0.92),
  glideTrail: fromResponse(0.26, 0.94),
  // things growing in with a little bounce (about 3% overshoot): a dialog, a bar item, a context menu's area lifting
  pop: fromResponse(0.38, 0.74),
  // and going away: no overshoot
  dismiss: fromResponse(0.2, 1),
  // a popup (menu, select, popover, tooltip) appearing, iOS-quick: from 0.9 of its size, no visible overshoot
  popup: fromResponse(0.2, 0.9),
  // and going: about 150 ms
  popupOut: fromResponse(0.09, 1),
  // a menu's glass leaving its button as a drop and filling out into the card (Glisse's, read off iOS)
  morph: { stiffness: 600, damping: 46, mass: 1 },
  // and running back into the button: slower, and through its start, so it is gone at once
  morphBack: { stiffness: 121, damping: 15.4, mass: 1 },
  // toasts arriving and restacking
  toast: fromResponse(0.5, 0.8),
  // a check mark or a chevron springing into place (a control's press is Glisse's, in components/press.ts)
  press: fromResponse(0.24, 0.58),
};

export type SpringName = keyof typeof springs;

/** The springs CSS transitions run on, as `linear()` easings; scripts/gen-easings.ts writes them into the tokens. */
export const cssSprings = [
  'pop',
  'dismiss',
  'popup',
  'popupOut',
  'toast',
  'press',
  'glide',
] as const satisfies readonly SpringName[];
