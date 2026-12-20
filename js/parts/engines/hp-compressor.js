// HP Compressor (ENG-09) — primary structure, category engines.
// Nine-stage high-pressure compressor.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'eng.hp-compressor';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the hp compressor geometry.
  return null;
}
