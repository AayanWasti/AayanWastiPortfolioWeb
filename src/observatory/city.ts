import { hash, clamp, smooth } from './math';
import { GlyphAtlas, surface, tint, type Surface } from './glyphs';

type Building = { x: number; width: number; height: number; roof: number; layer: number; seed: number; kind?: 'cn' | 'dome' | 'hall' };
type WindowCell = { x: number; y: number; phase: number; period: number; strength: number; warm?: number; };
export interface City { image: Surface; windows: WindowCell[]; nightWindows: WindowCell[]; height: number; }

/** Height is measured upward from the waterfront. Landmark proportions are independent of the cell grid. */
export function cnHalfWidth(fraction: number, height: number): number {
  if (fraction < 0 || fraction > 1) return 0;
  if (fraction < 0.595) return height * (0.009 + 0.046 * (1 - fraction / 0.64) ** 2);
  if (fraction < 0.69) return height * (0.017 + 0.052 * Math.sqrt(Math.max(0, 1 - ((fraction - 0.64) / 0.05) ** 2)));
  if (fraction < 0.795) return height * 0.009;
  if (fraction < 0.832) return height * (0.01 + 0.016 * Math.sin((fraction - 0.795) / 0.037 * Math.PI));
  return Math.max(1.1, height * 0.0035 * (1 - (fraction - 0.832) * 2));
}
function contains(b: Building, x: number, y: number): boolean {
  const local = x - b.x, f = y / b.height;
  if (f < 0 || f > 1) return false;
  if (b.kind === 'cn') return Math.abs(local) <= cnHalfWidth(f, b.height);
  if (b.kind === 'dome') return (local / (b.width / 2)) ** 2 + f * f <= 1;
  if (Math.abs(local) > b.width / 2) return false;
  if (b.kind === 'hall') return f < 0.72 + 0.28 * Math.sqrt(1 - (local / (b.width / 2)) ** 2);
  if (b.roof === 1 && f > 0.8) return Math.abs(local) < b.width * (0.5 - (f - 0.8) * 1.2);
  if (b.roof === 2 && f > 0.87) return Math.abs(local) < b.width * (f > 0.95 ? 0.12 : 0.32);
  if (b.roof === 3 && f > 0.9) return Math.abs(local) / b.width < (1 - f) * 5;
  return true;
}

export function makeCity(width: number, height: number, atlas: GlyphAtlas): City {
  const image = surface(width, height + 8, atlas.dpr);
  const buildings: Building[] = [];
  for (let layer = 0; layer < 3; layer++) {
    let x = -30, index = 0;
    while (x < width + 60) {
      const seed = layer * 100 + index++;
      const w = (22 + hash(seed, 1) * 43) * (layer === 0 ? 0.8 : 1);
      let h = height * (layer === 0 ? 0.16 + hash(seed, 2) * 0.37 : layer === 1 ? 0.13 + hash(seed, 2) * 0.43 : 0.06 + hash(seed, 2) * 0.23);
      // Let landmark clusters establish the skyline instead of uniformly random teeth.
      h *= 0.78 + 0.22 * Math.sin(x / width * Math.PI * 3) ** 2;
      buildings.push({x: x + w / 2, width: w, height: h, roof: Math.floor(hash(seed, 3) * 4), layer, seed});
      x += w * (0.85 + hash(seed, 4) * 0.12);
    }
  }
  const cnX = width < 760 ? width * 0.78 : width * 0.83;
  buildings.push(
    {x: width * 0.09, width: height * 0.19, height: height * 0.73, roof: 2, layer: 1, seed: 401},
    {x: width * 0.135, width: height * 0.13, height: height * 0.65, roof: 1, layer: 1, seed: 402},
    {x: width * 0.22, width: height * 0.15, height: height * 0.81, roof: 2, layer: 1, seed: 403},
    {x: width * 0.61, width: height * 0.17, height: height * 0.59, roof: 3, layer: 1, seed: 404},
    {x: cnX - height * 0.17, width: height * 0.39, height: height * 0.18, roof: 0, layer: 2, seed: 405, kind: 'dome'},
    {x: width * 0.4, width: height * 0.13, height: height * 0.42, roof: 0, layer: 1, seed: 406, kind: 'hall'},
    {x: width * 0.435, width: height * 0.1, height: height * 0.34, roof: 0, layer: 1, seed: 407, kind: 'hall'},
    {x: cnX, width: height * 0.14, height: height * 0.985, roof: 0, layer: 3, seed: 408, kind: 'cn'},
  );
  buildings.sort((a, b) => a.layer - b.layer);
  const windows: WindowCell[] = [];
  const nightWindows: WindowCell[] = [];
  // Resolve occlusion before painting: one winning building per character cell.
  for (let x = atlas.x / 2; x < width; x += atlas.x) {
    const candidates = buildings.filter(b => Math.abs(x - b.x) < b.width / 2 + atlas.x);
    for (let y = atlas.y / 2; y < height; y += atlas.y) {
      let winner: Building | undefined;
      for (const b of candidates) if (contains(b, x, y)) winner = b;
      if (!winner) continue;
      const b = winner;
      const col = Math.floor((x - b.x + b.width / 2) / atlas.x), row = Math.floor(y / atlas.y);
      const face = (x - b.x) / b.width;
      let tone = [0.43, 0.62, 0.77, 0.72][b.layer];
      let opacity = [0.38, 0.57, 0.76, 0.85][b.layer];
      tone += face > 0.12 ? 0.12 : -0.06;
      const mullion = col % (b.seed % 2 ? 3 : 4) === 0;
      const floor = row % 4 === 0;
      const noise = hash(col, row, b.seed);
      let character: string | undefined;
      if (b.kind === 'cn') {
        const f = y / b.height;
        tone = f > 0.61 && f < 0.665 ? 0.94 : 0.64;
        // The observation deck has its own warm interior lighting at night.
        if (f > 0.625 && f < 0.65 && col % 2 === 0) {
          nightWindows.push({x,y:height-y,phase:0,period:65,strength:.92,warm:.5});
        }
        character = f > 0.835 ? '|' : undefined;
        // '1' keeps the narrow antenna inside the measured monospace atlas.
        if (character) character = '1';
      } else if (b.kind === 'dome') {
        tone = 0.5 + Math.cos(face * 38) * 0.13;
      } else {
        if (floor) tone += 0.1;
        if (mullion) tone -= 0.1;
        if (!floor && !mullion) tone += noise > 0.7 ? -0.23 : 0.05;
        if (b.seed % 3 === 0 && mullion) character = '1';
        // Stable, sparse room lights, aligned to actual visible window cells.
        // Different floors and buildings have independent schedules; no global flicker.
        if (!floor && !mullion && y < b.height * 0.91 && noise > 0.38 && row % 2 === 1 && col % 2 === 0) {
          nightWindows.push({x, y: height - y, phase: hash(col,row,b.seed+11)*Math.PI*2,
            period: 24+hash(col,row,b.seed+29)*65, strength: .87+hash(col,row,b.seed+7)*.13,
            warm: hash(col,row,b.seed+41)});
        }
        if (noise > 0.968 && !floor && !mullion && y < b.height * 0.9) {
          windows.push({x, y: height - y, phase: hash(col, row, 3) * Math.PI * 2, period: 7 + hash(col, row, 8) * 19, strength: opacity * 0.22});
        }
      }
      atlas.draw(image.ctx, x, height - y, clamp(tone), opacity, character);
    }
  }
  image.ctx.globalAlpha = 1;
  tint(image, '#70757c');
  return { image, windows, nightWindows, height };
}

export function paintWindows(ctx: CanvasRenderingContext2D, city: City, time: number, atlas: GlyphAtlas) {
  for (const w of city.windows) {
    const amount = smooth(0.65, 0.98, Math.sin(time / w.period * Math.PI * 2 + w.phase));
    atlas.draw(ctx, w.x, w.y, 0.8, amount * w.strength, '0');
  }
  ctx.globalAlpha = 1;
}

/** Bright window-shaped pixels, drawn directly on the final night layer.
 * Keep their spacing tied to the actual building cells, independent of font rasterization. */
export function paintNightWindows(ctx: CanvasRenderingContext2D, city: City, time: number, atlas: GlyphAtlas, opacity = 1) {
  const wWidth = Math.max(1.7, atlas.x * .72);
  const wHeight = Math.max(2.4, atlas.y * .62);
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  for (const w of city.nightWindows) {
    const phase = Math.sin(time / w.period * Math.PI * 2 + w.phase);
    const activity = (w.warm ?? 0) > .84 ? .04 + .96 * smooth(-.55, -.22, phase) : .92 + .08 * phase;
    const brightness = clamp(w.strength * activity * opacity);
    if (brightness < .06) continue;
    const x = w.x - wWidth / 2, y = w.y - wHeight / 2;
    // A soft one-cell halo; no expensive per-window blur filter.
    ctx.globalAlpha = brightness * .16;
    ctx.fillStyle = '#ffb941';
    ctx.fillRect(x - .7, y - .7, wWidth + 1.4, wHeight + 1.4);
    ctx.globalAlpha = brightness;
    ctx.fillStyle = (w.warm ?? 0) < .3 ? '#ffc34d' : '#ffe07a';
    ctx.fillRect(x, y, wWidth, wHeight);
    // Small pale centre gives each light a luminous appearance at normal zoom.
    ctx.globalAlpha = brightness * .85;
    ctx.fillStyle = '#fff1b2';
    ctx.fillRect(x + wWidth * .24, y + wHeight * .16, wWidth * .52, wHeight * .68);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
