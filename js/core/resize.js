// Keeps the canvas, camera and line materials in sync with the window size.
export function createResize({ renderer, camera, onResize }) {
  const apply = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    onResize?.(w, h);
  };
  window.addEventListener('resize', apply);
  apply();
  return apply;
}
