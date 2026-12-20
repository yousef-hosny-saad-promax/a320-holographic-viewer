// Fuselage Skin Panels (FRM-03) — primary structure, category frame.
// Chem-milled skin panels, lap-jointed along the stringer lines.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'frm.fus-skin';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the fuselage skin panels geometry.
  return null;
}
