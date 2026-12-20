// Forward Fuselage Section (FUS-04) — primary structure, category fuselage.
// Forward section 13/14 with the main passenger door.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'fus.forward-section';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the forward fuselage section geometry.
  return null;
}
