// Tail Cone (FUS-07) — primary structure, category fuselage.
// Section 18 tail cone housing the APU and the stabiliser attachments.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'fus.tail-cone';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the tail cone geometry.
  return null;
}
