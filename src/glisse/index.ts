// Glisse (github.com/0kzh/glisse, MIT, Kelvin Zhang), vendored at 91ea5e9: the glass material and the press and
// lens engine its controls are built from, which its package doesn't export. See LICENSE here. Changed: one unused
// local taken out of refraction.ts's bend() (our stricter compiler settings reject it); Chromium bends marked content
// through backdrop-filter (refraction.ts); drawn.ts surveys and measures content less often (see CHANGELOG 0.2.2);
// rehearsals wait for a control near the screen and a page not scrolled, step on spare frames, and aren't redone
// for a backdrop that only grew (0.2.7); findBackdrop reads the page's marks once for all glass told of a change, and
// a rehearsal's copy has its labels and title emptied (0.2.8); drawn glass leaves popovers (sheets) out of its content (0.2.9);
// the glass at rest (styles, rim) is apart from the engine that moves and bends it, which loads once the page is used
// (load.ts; shapeOf and the rim moved out of lens.ts and refraction.ts into shape.ts and rim.ts, and useRefraction and
// usePress each wrap a function that attaches to an element: 0.3.0).
import css from './styles.css?raw';
import { insertStyles } from './internal/styles';

insertStyles(css);

export { Glass } from './glass';
export { held, HOLD } from './internal/hold';
export { refractsBackdrop } from './internal/rim';
export { createSpring, type Spring } from './internal/spring';
export { engine, loadEngine, useBend, useGlassPress, whenEngine, type Engine } from './load';
export type { BackdropLens, Fitted, Lens, LensOptions, Optic, Rehearsal } from './engine';
