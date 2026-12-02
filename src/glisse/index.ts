// Glisse (github.com/0kzh/glisse, MIT, Kelvin Zhang), vendored at 91ea5e9: the glass material and the press and
// lens engine its controls are built from, which its package doesn't export. See LICENSE here. Unchanged but for
// one unused local taken out of refraction.ts's bend(), which our stricter compiler settings reject.
import css from './styles.css?raw';
import { insertStyles } from './internal/styles';

insertStyles(css);

export { Glass } from './glass';
export { held, HOLD } from './internal/hold';
export {
  createBackdropLens,
  createLens,
  liftAhead,
  quiet,
  understudy,
  unseen,
  boxUnits,
  type LensOptions,
} from './internal/lens';
export { createOpticLens, drawsGlass, type Optic } from './internal/optics';
export { usePress } from './internal/press';
export { kindOf, refractSelection, refractsBackdrop, rehearsing, useRefraction, type Rehearsal } from './internal/refraction';
export { createSpring, type Spring } from './internal/spring';
