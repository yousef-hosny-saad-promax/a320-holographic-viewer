// Horizontal Stabiliser Fixed Trailing Edge Panels (EMP-08) — secondary structure, category empennage.
// Fixed trailing edge panels ahead of the elevator.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'emp.stab-te-panels';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the horizontal stabiliser fixed trailing edge panels geometry.
  return null;
}
