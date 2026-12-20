// Main Gear Door (GER-10) — secondary structure, category gear.
// Main gear bay door, sequenced with the leg.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'ger.main-door';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the main gear door geometry.
  return null;
}
