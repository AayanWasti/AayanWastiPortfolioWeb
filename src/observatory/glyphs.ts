import { clamp } from './math';
export function surface(width: number, height: number, dpr = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width * dpr));
  canvas.height = Math.max(1, Math.ceil(height * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { canvas, ctx, width, height };
}
export type Surface = ReturnType<typeof surface>;

/** Rasterize once. Rank actual font coverage, then use a 256-entry density lookup. */
export class GlyphAtlas {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  private readonly atlas: Surface;
  private readonly slot: number;
  private readonly codes = " .,:;!il/\\-=+*o0O%&#@MW128";
  private readonly lookup = new Uint8Array(256);
  constructor(size: number, density: number, readonly dpr: number, weight = 400) {
    this.size = size;
    this.x = size * 0.65 / density;
    this.y = size * 1.03 / density;
    this.slot = Math.ceil(size * 1.9 * dpr);
    this.atlas = surface(this.slot * this.codes.length, this.slot);
    const { ctx } = this.atlas;
    ctx.font = `${weight} ${size * dpr}px "IBM Plex Mono", "Courier New", monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    const coverage: { code: number; value: number }[] = [];
    for (let i = 0; i < this.codes.length; i++) {
      ctx.fillText(this.codes[i], (i + 0.5) * this.slot, this.slot / 2);
      const pixels = ctx.getImageData(i * this.slot, 0, this.slot, this.slot).data;
      let value = 0;
      for (let k = 3; k < pixels.length; k += 4) value += pixels[k];
      coverage.push({ code: i, value });
    }
    coverage.sort((a, b) => a.value - b.value);
    const max = coverage[coverage.length - 1].value;
    for (let i = 0; i < 256; i++) {
      const target = i / 255 * max;
      this.lookup[i] = coverage.reduce((best, item) => Math.abs(item.value - target) < Math.abs(best.value - target) ? item : best).code;
    }
  }
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, tone: number, opacity = 1, character?: string) {
    const code = character ? this.codes.indexOf(character) : this.lookup[Math.round(clamp(tone) * 255)];
    if (code <= 0 || opacity <= 0.005) return;
    ctx.globalAlpha = clamp(opacity);
    const s = this.slot / this.dpr;
    ctx.drawImage(this.atlas.canvas, code * this.slot, 0, this.slot, this.slot, x - s / 2, y - s / 2, s, s);
  }
}

export function tint(target: Surface, color: string) {
  const {ctx, width, height} = target;
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';
}
