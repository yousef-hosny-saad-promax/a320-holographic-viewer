// Quality presets. "Medium" is the default so the viewer stays usable on integrated GPUs.
// dpr: device-pixel-ratio cap, fps: render cap, shadow: shadow-map size (0 = no shadows),
// clouds: sky cloud instances, liveryW/H: procedural texture size,
// fusRows/fusCols: fuselage tessellation, loftN: airfoil loft resolution, lathe: revolution segments.
export const QUALITY = {
  Low: {
    label: 'Low', dpr: 0.85, fps: 30, shadow: 0, clouds: 36,
    liveryW: 512, liveryH: 1024, fusRows: 64, fusCols: 32, loftN: 18, lathe: 20,
  },
  Medium: {
    label: 'Medium', dpr: 1.0, fps: 40, shadow: 1024, clouds: 60,
    liveryW: 1024, liveryH: 2048, fusRows: 96, fusCols: 48, loftN: 26, lathe: 28,
  },
  High: {
    label: 'High', dpr: 1.5, fps: 60, shadow: 1536, clouds: 96,
    liveryW: 1536, liveryH: 3072, fusRows: 128, fusCols: 56, loftN: 32, lathe: 40,
  },
  Ultra: {
    label: 'Ultra', dpr: 2.0, fps: 60, shadow: 2048, clouds: 140,
    liveryW: 2048, liveryH: 4096, fusRows: 160, fusCols: 72, loftN: 40, lathe: 56,
  },
};
export const DEFAULT_QUALITY = 'Medium';
export const QUALITY_NAMES = ['Low', 'Medium', 'High', 'Ultra'];
