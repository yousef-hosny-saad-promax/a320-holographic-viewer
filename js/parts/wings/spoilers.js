// Spoiler Panels (WNG-10) — secondary structure, category wings.
// Five spoiler panels per wing for roll spoiling and lift dump.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'wng.spoilers';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the spoiler panels geometry.
  return null;
}
