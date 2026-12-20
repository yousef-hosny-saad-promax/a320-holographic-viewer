// Nose Wheels (GER-02) — secondary structure, category gear.
// Twin nose wheels on a common axle.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'ger.nose-wheels';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the nose wheels geometry.
  return null;
}
