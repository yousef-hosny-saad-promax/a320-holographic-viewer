// Real A320-200 reference dimensions (metres) and layout constants.
// Axis convention: +Z = nose, +Y = up, origin on the fuselage axis at mid-length.
export const DIM = {
  length: 37.57, span: 35.8, height: 11.76, fuselageD: 3.95, fuselageH: 4.14,
  halfSpanWing: 17.6, sharkletH: 2.4,
  groundY: -4.0,
  engineX: 5.75, engineY: -2.55, engineZ: 2.35,
  tailStart: 0.22, noseStart: 0.87,
  windowsPerSide: 39, windowPitch: 0.508, windowZ0: 11.3,
  seatRows: 28, seatPitch: 0.76, seatZ0: 10.6,
  doors: [{ z: 12.4, w: 0.76, h: 1.83, name: 'L1/R1' }, { z: -10.0, w: 0.76, h: 1.83, name: 'L2/R2' }],
  exits: [{ z: 2.0, w: 0.51, h: 1.0 }, { z: 0.95, w: 0.51, h: 1.0 }],
};

export const R = DIM.fuselageD / 2;
export const HH = DIM.fuselageH / 2;
export const L = DIM.length;

/** Fuselage radius factor + centre-line offset as a function of normalised length s (0 = tail, 1 = nose). */
export function fusProfile(s) {
  if (s < DIM.tailStart) {
    const k = s / DIM.tailStart;
    return { f: 0.06 + 0.94 * (1 - Math.pow(1 - k, 2.0)), yc: 1.25 * Math.pow(1 - k, 2) };
  }
  if (s > DIM.noseStart) {
    const u = (s - DIM.noseStart) / (1 - DIM.noseStart);
    return { f: Math.max(0, Math.pow(1 - Math.pow(u, 2.2), 0.5)), yc: -0.4 * u * u };
  }
  return { f: 1, yc: 0 };
}

/** Point on the fuselage skin: s along length (0 tail … 1 nose), a = angle from the top (rad). */
export function fusPoint(s, a, out = { x: 0, y: 0, z: 0 }) {
  const { f, yc } = fusProfile(s);
  out.x = R * f * Math.sin(a);
  out.y = yc + HH * f * Math.cos(a);
  out.z = -L / 2 + s * L;
  return out;
}

export const zToS = (z) => (z + L / 2) / L;

// Wing planform helpers (right wing, x >= 0).
export const WING = {
  rootX: 1.7, kinkX: 6.2, tipX: 17.6,
  tan: Math.tan(27 * Math.PI / 180),
  dih: Math.tan(5 * Math.PI / 180),
  y: (x) => -1.15 + (x - 1.7) * Math.tan(5 * Math.PI / 180),
  chord: (x) => x < 6.2 ? 6.9 + (4.5 - 6.9) * (x - 1.7) / 4.5 : 4.5 + (1.45 - 4.5) * (x - 6.2) / (17.6 - 6.2),
  le: (x) => 3.7 - Math.tan(27 * Math.PI / 180) * (x - 1.7) * (x < 6.2 ? 0.95 : 1.0),
};
