/** A paused clock never catches up hidden time. Reduced motion still supports explicit redraws. */
export function createScheduler(frame: (time: number, delta: number) => void) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let id = 0, last = 0, time = 0, disposed = false;
  const tick = (now: number) => {
    id = 0;
    const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now; time += delta;
    frame(time, delta);
    if (!disposed && !document.hidden && !motion.matches) id = requestAnimationFrame(tick);
  };
  const refresh = () => {
    cancelAnimationFrame(id); id = 0; last = 0;
    if (!document.hidden && !disposed) id = requestAnimationFrame(tick);
  };
  motion.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  refresh();
  return {
    refresh,
    isReduced: () => motion.matches,
    stop() {
      disposed = true; cancelAnimationFrame(id);
      motion.removeEventListener('change', refresh);
      document.removeEventListener('visibilitychange', refresh);
    },
  };
}
