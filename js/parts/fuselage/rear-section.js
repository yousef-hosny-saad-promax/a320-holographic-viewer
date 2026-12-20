// Rear Fuselage Section (FUS-06) — primary structure, category fuselage.
// Rear section 16/17 with the aft passenger door.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'fus.rear-section';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the rear fuselage section geometry.
  return null;
}
