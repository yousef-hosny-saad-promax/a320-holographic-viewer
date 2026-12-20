// Nose Drag Brace (GER-03) — primary structure, category gear.
// Drag brace locking the nose gear down.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'ger.nose-drag-brace';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the nose drag brace geometry.
  return null;
}
