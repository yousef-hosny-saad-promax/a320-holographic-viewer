// Fin Spar Box (FRM-16) — primary structure, category frame.
// Carbon spar box transferring fin loads into the tail cone.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'frm.fin-spar-box';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the fin spar box geometry.
  return null;
}
