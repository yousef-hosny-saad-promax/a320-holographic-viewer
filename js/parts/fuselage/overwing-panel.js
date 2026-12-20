// Overwing Panel (FUS-10) — secondary structure, category fuselage.
// Removable overwing skin panel above the centre section.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'fus.overwing-panel';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the overwing panel geometry.
  return null;
}
