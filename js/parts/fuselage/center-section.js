// Centre Fuselage Section (FUS-05) — primary structure, category fuselage.
// Centre section 15, the wing box intersection and overwing exit bay.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'fus.center-section';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the centre fuselage section geometry.
  return null;
}
