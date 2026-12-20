// Passenger Door L2/R2 (FUS-14) — secondary structure, category fuselage.
// Type C aft passenger door with integral slide pack.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'fus.pax-door-aft';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the passenger door l2/r2 geometry.
  return null;
}
