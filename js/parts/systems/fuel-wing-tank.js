// Wing Fuel Tank (SYS-02) — primary structure, category systems.
// Integral wing tank between the front and rear spars.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'sys.fuel-wing-tank';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the wing fuel tank geometry.
  return null;
}
