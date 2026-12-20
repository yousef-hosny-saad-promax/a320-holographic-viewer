// Belly Fairing (Fore) (FUS-08) — secondary structure, category fuselage.
// Forward belly fairing closing the wing-to-fuselage junction.
// Geometry module, imported lazily by the layer manager when this layer is selected.
export const id = 'fus.belly-fairing-fore';

/**
 * Build one instance of this part.
 * @param {{ side: 'L'|'R'|'C', spec: object, quality: object }} ctx
 *   side — which airframe side to build; spec — the partsDb record for this part.
 * @returns {import('three').Object3D|null} null while the geometry is still to be modelled.
 */
export function build(ctx) {
  // TODO(phase 2): model the belly fairing (fore) geometry.
  return null;
}
