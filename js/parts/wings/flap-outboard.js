// Outboard Flap (WNG-08) — secondary structure, category wings.
// Single-slotted outboard flap.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'wng.flap-outboard';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the outboard flap geometry.
  return null;
}
