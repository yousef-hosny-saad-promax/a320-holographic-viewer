// Electrical Harness (SYS-04) — secondary structure, category systems.
// Main electrical harness runs along the crown.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'sys.electrical-harness';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the electrical harness geometry.
  return null;
}
