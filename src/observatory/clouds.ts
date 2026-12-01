import { fbm, hash, smooth, clamp } from './math';
import { GlyphAtlas, surface, type Surface } from './glyphs';

type Lobe = {x: number; y: number; rx: number; ry: number};
type CloudCell = {x: number; y: number; u: number; v: number; depth: number; light: number; edge: number};
export interface CloudSprite {
  current: Surface; previous: Surface; cells: CloudCell[]; seed: number; updatedAt: number; interval: number;
}

export function makeCloud(size: number, seed: number, atlas: GlyphAtlas): CloudSprite {
  const lobes: Lobe[] = [];
  // A broad, low shelf supports irregular towers of cumulus; every seed has a different profile.
  lobes.push({x: 0, y: 0.15, rx: 0.92, ry: 0.23});
  for (let i = 0; i < 7; i++) {
    const x = -0.73 + i * 0.245;
    const middle = 1 - Math.abs(x);
    lobes.push({x, y: 0.07 - middle * (0.13 + hash(i, seed, 1) * 0.22),
      rx: 0.2 + hash(i, seed, 2) * 0.15, ry: 0.18 + middle * 0.24 + hash(i, seed, 3) * 0.13});
  }
  const minX = Math.min(...lobes.map(l => l.x - l.rx)) - 0.06;
  const maxX = Math.max(...lobes.map(l => l.x + l.rx)) + 0.06;
  const minY = Math.min(...lobes.map(l => l.y - l.ry)) - 0.06;
  const maxY = Math.max(...lobes.map(l => l.y + l.ry)) + 0.06;
  const width = Math.ceil((maxX - minX) * size), height = Math.ceil((maxY - minY) * size);
  const field = (x: number, y: number) => {
    let depth = 0;
    for (const l of lobes) {
      const d = 1 - ((x - l.x) / l.rx) ** 2 - ((y - l.y) / l.ry) ** 2;
      if (d <= 0) continue;
      const z = Math.sqrt(d) * l.ry;
      // Smooth maximum blends the joining volumes without clipping their extremities.
      const h = Math.max(0, 0.075 - Math.abs(z - depth)) / 0.075;
      depth = Math.max(depth, z) + h * h * 0.01875;
    }
    return depth;
  };
  const cells: CloudCell[] = [];
  for (let y = atlas.y; y < height; y += atlas.y) {
    for (let x = atlas.x; x < width; x += atlas.x) {
      const u = x / size + minX, v = y / size + minY, depth = field(u, v);
      if (depth <= 0) continue;
      const dx = (field(u + 0.012, v) - field(u - 0.012, v)) / 0.024;
      const dy = (field(u, v + 0.012) - field(u, v - 0.012)) / 0.024;
      const length = Math.hypot(dx, dy, 1);
      const light = clamp((dx * 0.4 + dy * 0.65 + 0.65) / length);
      cells.push({x, y, u, v, depth, light, edge: smooth(0, 0.11, depth)});
    }
  }
  return { current: surface(width, height, atlas.dpr), previous: surface(width, height, atlas.dpr), cells, seed, updatedAt: -1, interval: 0.42 };
}
export function paintCloud(cloud: CloudSprite, atlas: GlyphAtlas, time: number, density: number) {
  const swap = cloud.previous; cloud.previous = cloud.current; cloud.current = swap;
  const {ctx, width, height} = cloud.current;
  ctx.clearRect(0, 0, width, height);
  for (const c of cloud.cells) {
    const billow = fbm(c.u * 5 + cloud.seed, c.v * 5 + time * 0.018, time * 0.024 + cloud.seed);
    const baseShadow = smooth(-0.2, 0.35, c.v);
    const tone = clamp((0.18 + (1 - c.light) * 0.36 + baseShadow * 0.21 + (billow - 0.5) * 0.25) * density);
    atlas.draw(ctx, c.x, c.y, tone, c.edge * 0.78);
  }
  ctx.globalAlpha = 1;
  if (cloud.updatedAt < 0) cloud.previous.ctx.drawImage(cloud.current.canvas, 0, 0, width, height);
  cloud.updatedAt = time;
}
