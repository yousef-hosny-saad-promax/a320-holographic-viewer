// Render modes: which registry categories each mode shows, its label and default environment.
export const MODE_NAMES = {
  1: 'Photoreal',
  2: 'Holo Wire',
  3: 'X-Ray',
  4: 'Cabin Tunnel',
  5: 'Cinematic',
  6: 'Glass',
};

export const DEFAULT_ENV = { 1: 'hangar', 2: 'hangar', 3: 'hangar', 4: 'studio', 5: 'sky', 6: 'hangar' };

export function catsFor(mode, heat) {
  switch (mode) {
    case 1: return new Set(['real']);
    case 2: return new Set(['holo', 'coreWire', 'cables', 'holoGrid', ...(heat ? ['coreHeat'] : [])]);
    case 3: return new Set(['holo', 'coreSolid', 'coreSeat', 'coreHeat', 'cables', 'holoGrid']);
    case 4: return new Set(['cabin', 'coreSolid', 'coreSeat']);
    case 5: return new Set(['real']);
    // Glass: clear shell over the internal systems, no wireframe between the eye and the structure.
    case 6: return new Set(['glass', 'coreSolid', 'coreMach', 'fuelSys', 'cables', ...(heat ? ['coreHeat'] : [])]);
    default: return new Set(['real']);
  }
}
