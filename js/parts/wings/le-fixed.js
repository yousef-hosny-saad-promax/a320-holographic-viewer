// Wing Leading Edge (WNG-01) — secondary structure, category wings.
// Fixed D-nose leading edge ahead of the front spar.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'wng.le-fixed';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the wing leading edge geometry.
  return null;
}
