// Passenger Door L1/R1 (FUS-13) — secondary structure, category fuselage.
// Type C forward passenger door with integral slide pack.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'fus.pax-door-fwd';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the passenger door l1/r1 geometry.
  return null;
}
