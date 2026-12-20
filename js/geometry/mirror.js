// Mirror a geometry across X=0 while keeping outward winding.
export function mirrorX(g) {
  const m = g.clone();
  const p = m.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i));
  const ix = m.index;
  for (let i = 0; i < ix.count; i += 3) {
    const t = ix.getX(i + 1);
    ix.setX(i + 1, ix.getX(i + 2));
    ix.setX(i + 2, t);
  }
  m.computeVertexNormals();
  m.userData.grid = g.userData.grid;
  return m;
}
