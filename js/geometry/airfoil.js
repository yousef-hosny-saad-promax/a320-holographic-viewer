// Closed NACA-4-digit-style airfoil loop (TE -> upper -> LE -> lower -> TE).
export function airfoilLoop(n, t, m = 0) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI * 2;
    const x = (1 + Math.cos(th)) / 2;
    const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = m * 4 * x * (1 - x);
    pts.push({ x, y: yc + (th < Math.PI ? yt : -yt) });
  }
  pts[n] = { ...pts[0] };
  return pts;
}
