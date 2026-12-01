export const defaults = {
  radius: 250,
  ellipse: 44,
  tilt: 16,
  perspective: 1000,
  scale: 1,
  spacing: 1,
  opacity: 0.6,
  stiffness: 110,
  damping: 1,
  sensitivity: 0.004,
  speed: 1,
  path: 0.15,
};
export const tuning = { ...defaults };
export const TUNE = "orbit-tune";
export const ACCENT = "orbit-accent";
export const mod = (x: number, n: number) => ((x % n) + n) % n;
export function pose(index: number, position: number, count: number, width: number) {
  const angle = ((index - position) * Math.PI * 2) / count;
  const depth = (Math.cos(angle) + 1) / 2;
  const mobile = width < 500;
  const radius = Math.min(width * (mobile ? 0.53 : 0.39), tuning.radius) * tuning.spacing;
  return {
    x: Math.sin(angle) * radius,
    y: -(1 - depth) * tuning.ellipse,
    z: -(1 - depth) * 220,
    scale: (mobile ? 0.55 + depth * 0.45 : 0.48 + depth * 0.52) * tuning.scale,
    rotate: -Math.sin(angle) * tuning.tilt,
    opacity: tuning.opacity + (1 - tuning.opacity) * depth,
    depth,
  };
}
export function spring(x: number, v: number, target: number, dt: number) {
  const steps = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / steps;
  const k = tuning.stiffness;
  const c = 2 * Math.sqrt(k) * tuning.damping;
  for (let i = 0; i < steps; i++) {
    v += (k * (target - x) - c * v) * h;
    x += v * h;
  }
  return { x, v };
}
export function accent(color: string) {
  window.dispatchEvent(new CustomEvent(ACCENT, { detail: color }));
}
