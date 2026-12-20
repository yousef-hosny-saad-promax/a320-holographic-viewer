// Frame loop with a quality-driven FPS cap and automatic pause when the tab is hidden.
export function startFrameLoop({ tick, fps = 60 }) {
  let target = fps;
  let raf = 0;
  let last = performance.now();
  let acc = 0;
  let running = true;

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const interval = 1000 / target;
    const elapsed = now - last;
    if (elapsed < interval) return;
    // keep the simulated delta stable even when a frame is dropped
    const dt = Math.min(elapsed / 1000, 0.08);
    last = now - (elapsed % interval);
    acc += dt;
    if (running) tick(dt, acc);
  };

  const onVisibility = () => {
    running = !document.hidden;
    last = performance.now();
  };
  document.addEventListener('visibilitychange', onVisibility);
  raf = requestAnimationFrame(frame);

  return {
    setFps(next) { target = Math.max(1, next); },
    stop() { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onVisibility); },
  };
}
