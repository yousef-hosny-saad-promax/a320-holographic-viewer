// Aileron (WNG-09) — secondary structure, category wings.
// Outboard aileron, roll control.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'wng.aileron';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the aileron geometry.
  return null;
}
