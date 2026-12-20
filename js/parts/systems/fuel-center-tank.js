// Centre Tank (SYS-01) — primary structure, category systems.
// Integral centre wing box fuel tank.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'sys.fuel-center-tank';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the centre tank geometry.
  return null;
}
