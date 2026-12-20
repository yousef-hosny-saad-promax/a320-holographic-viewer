// Nose Fuselage Section (FUS-02) — primary structure, category fuselage.
// Nose section 11/12 with the flight deck cut-out.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'fus.nose-section';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the nose fuselage section geometry.
  return null;
}
