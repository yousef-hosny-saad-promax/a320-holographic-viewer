// Extract structural lines (frames / ribs and stringers) from a gridded loft mesh.
export function gridLines(g, rowStep, colStep, closed = true) {
  const { rows, cols } = g.userData.grid;
  const p = g.attributes.position;
  const out = [];
  const push = (i, j) => out.push(p.getX(i), p.getY(i), p.getZ(i), p.getX(j), p.getY(j), p.getZ(j));
  if (rowStep > 0) {
    for (let r = 0; r < rows; r += rowStep) {
      for (let c = 0; c < cols - 1; c++) push(r * cols + c, r * cols + c + 1);
    }
  }
  if (colStep > 0) {
    for (let c = 0; c < cols - (closed ? 1 : 0); c += colStep) {
      for (let r = 0; r < rows - 1; r++) push(r * cols + c, (r + 1) * cols + c);
    }
  }
  return new Float32Array(out);
}
