// Forward Pressure Bulkhead (FRM-04) — primary structure, category frame.
// Domed bulkhead closing the pressurised nose compartment behind the radome.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'frm.fwd-bulkhead';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the forward pressure bulkhead geometry.
  return null;
}
