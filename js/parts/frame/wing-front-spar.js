// Wing Front Spar (FRM-10) — primary structure, category frame.
// Front spar carrying the leading edge and upper surface loads.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'frm.wing-front-spar';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the wing front spar geometry.
  return null;
}
