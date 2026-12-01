import { ACCENT } from "../carousel/motion";
import { GlyphAtlas, surface, tint, type Surface } from "./glyphs";
import { makePlanet, paintPlanet, type PlanetSprite } from "./planets";
import { makeCloud, paintCloud, type CloudSprite } from "./clouds";
import { makeCity, paintWindows, paintNightWindows, type City } from "./city";
import { atmosphereColor } from "./colors";
import { clamp, hash } from "./math";
import { createScheduler } from "./scheduler";
import type { Settings, PlanetKind } from "./settings";

export interface RenderStats {
  fps: number;
  mean: number;
  p95: number;
  texture: number;
  glyphs: number;
  reduced: boolean;
}
type PlanetPlacement = { sprite: PlanetSprite; x: number; y: number; phase: number };
type CloudPlacement = { sprite: CloudSprite; x: number; y: number; speed: number };

export function createObservatory(
  skyCanvas: HTMLCanvasElement,
  cityCanvas: HTMLCanvasElement,
  windowCanvas: HTMLCanvasElement,
  initial: Settings,
  onStats?: (stats: RenderStats) => void,
) {
  const sky = skyCanvas.getContext("2d"),
    cityContext = cityCanvas.getContext("2d"),
    windows = windowCanvas.getContext("2d");
  if (!sky || !cityContext || !windows) return null;
  // Stable non-null references also make callback ownership clear to strict TypeScript.
  const ctx = sky,
    cityCtx = cityContext,
    winCtx = windows;
  let projectColor = "#558c72",
    previousColor = projectColor,
    colorAt = -10000;
  const onAccent = (event: Event) => {
    previousColor = atmosphereColor(Math.min(1, (performance.now() - colorAt) / 900), 1, [
      previousColor,
      projectColor,
      projectColor,
    ]);
    projectColor = (event as CustomEvent<string>).detail;
    colorAt = performance.now();
    scheduler.refresh();
  };
  let dark = document.documentElement.dataset.theme === "dark";
  let settings = initial,
    width = 0,
    height = 0,
    dpr = 1,
    clock = 0;
  let atlas: GlyphAtlas, cityAtlas: GlyphAtlas, city: City;
  let colored: Surface, mask: Surface;
  let planets: PlanetPlacement[] = [],
    clouds: CloudPlacement[] = [];
  let needsLayout = true,
    needsMask = true,
    cityDirty = true,
    disposed = false;
  let nextWindows = -1,
    statsAt = 0,
    frameCount = 0,
    lastFrame = 0;
  const durations: number[] = [],
    textureDurations: number[] = [],
    intervals: number[] = [];
  const stars = Array.from({ length: 180 }, (_, i) => ({
    x: hash(i, 6),
    y: hash(i, 7),
    phase: hash(i, 8) * 6.28,
    speed: 0.3 + hash(i, 9) * 0.5,
  }));

  function prepare() {
    width = document.documentElement.clientWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const canvas of [skyCanvas, cityCanvas, windowCanvas]) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }
    for (const context of [ctx, cityCtx, winCtx]) context.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mobile = width < 760;
    atlas = new GlyphAtlas(settings.characterSize * (mobile ? 0.88 : 1), settings.density, dpr, 600);
    cityAtlas = new GlyphAtlas(settings.characterSize * 0.84, settings.density * 1.07, dpr);
    colored = surface(width, height, dpr);
    mask = surface(width, height, dpr);
    const spacious = width >= 1100;
    const gutter = Math.max(90, (width - 700) / 2);
    const layouts: { kind: PlanetKind; x: number; y: number; r: number }[] = spacious
      ? [
          { kind: "saturn", x: gutter * 0.49, y: height * .17, r: Math.min(60, gutter * .155) },
          { kind: "gas", x: width - gutter * .48, y: height * .19, r: Math.min(78, gutter * .205) },
          { kind: "terrestrial", x: width - gutter * .48, y: height * .19, r: Math.min(25, gutter * .073) },
        ]
      : [
          { kind: "saturn", x: width * .11, y: 39, r: Math.min(29, width * .07) },
          { kind: "gas", x: width * .88, y: 39, r: Math.min(32, width * .077) },
          { kind: "terrestrial", x: width * .88, y: 39, r: Math.min(12, width * .026) },
        ];
    planets = layouts.map((p, i) => {
      const control = settings.planets[p.kind];
      const sprite = makePlanet(p.kind, p.r * control.size, atlas);
      paintPlanet(sprite, atlas, clock, settings, dark);
      return {
        sprite,
        x: p.x + (control.x * width) / 100,
        y: p.y + (control.y * height) / 100,
        phase: i * 2,
      };
    });
    const cityHeight = Math.min(settings.skylineHeight * (mobile ? .55 : 1), height * .28);
    const cloudSize = (spacious ? 65 : Math.min(38, width * .092)) * settings.cloudSize;
    const layout = [[.14, .5],[.53,.29],[.89,.65]];
    clouds = layout.map(([x,speed],i)=>{
      const sprite=makeCloud(cloudSize*(i===2?.75:1),i*13+3,atlas);
      paintCloud(sprite,atlas,clock,settings.cloudDensity);
      // Keep the lowest cloud character above the main rooftops; the tower is allowed to pierce the cloud layer.
      const y=height-cityHeight*(.88+i%2*.07)-sprite.current.height/2;
      return {sprite,x:width*x,y,speed};
    });
    city = makeCity(width, cityHeight, cityAtlas);
    if(dark) tint(city.image, "#9ba7ba");
    needsLayout = false;
    needsMask = true;
    cityDirty = true;
    nextWindows = -1;
  }

  function updateMask() {
    mask.ctx.clearRect(0, 0, width, height);
    // Derive exclusions from actual content, including wrapping and anchor navigation.
    const elements = document.querySelectorAll(
      ".site-header, .intro, .orbit-caption, footer > span, footer > a",
    );
    for (const element of elements) {
      const r = element.getBoundingClientRect();
      // Intro padding is free sky: mask its text children instead of its whole section box.
      const boxes = element.classList.contains("intro")
        ? [...element.children].map((child) => child.getBoundingClientRect())
        : [r];
      for (const box of boxes) {
        if (box.bottom < 0 || box.top > height) continue;
        mask.ctx.fillStyle = "#fff";
        mask.ctx.shadowColor = "#fff";
        mask.ctx.shadowBlur = 14 * dpr;
        mask.ctx.fillRect(box.left - 8, box.top - 6, box.width + 16, box.height + 12);
      }
    }
    mask.ctx.shadowBlur = 0;
    needsMask = false;
    cityDirty = true;
    nextWindows = -1;
  }
  function exclude(context: CanvasRenderingContext2D) {
    context.globalAlpha = 1;
    context.globalCompositeOperation = "destination-out";
    context.drawImage(mask.canvas, 0, 0, width, height);
    context.globalCompositeOperation = "source-over";
  }
  function blend(sprite: PlanetSprite | CloudSprite, x: number, y: number, time: number) {
    const a = clamp((time - sprite.updatedAt) / sprite.interval);
    const w = sprite.current.width,
      h = sprite.current.height;
    // Additive alpha produces a true linear crossfade rather than a dip in ink density.
    ctx.globalAlpha = 1 - a;
    ctx.drawImage(sprite.previous.canvas, x - w / 2, y - h / 2, w, h);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = a;
    ctx.drawImage(sprite.current.canvas, x - w / 2, y - h / 2, w, h);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
  function frame(_time: number, delta: number) {
    const start = performance.now();
    clock += delta * settings.animationSpeed;
    const now = start;
    if (lastFrame && delta > 0) intervals.push(now - lastFrame);
    lastFrame = now;
    if (needsLayout) prepare();
    if (needsMask) updateMask();
    const still = scheduler.isReduced() || settings.animationSpeed === 0;
    if (!still) {
      // At most one expensive texture update per display frame; motion remains at RAF cadence.
      const jobs = [
        ...planets.map((p) => ({
          due: (clock - p.sprite.updatedAt) / p.sprite.interval,
          run: () => paintPlanet(p.sprite, atlas, clock, settings, dark),
        })),
        ...clouds.map((c) => ({
          due: (clock - c.sprite.updatedAt) / c.sprite.interval,
          run: () => paintCloud(c.sprite, atlas, clock, settings.cloudDensity),
        })),
      ];
      const job = jobs.reduce((a, b) => (a.due > b.due ? a : b));
      if (job.due >= 1) {
        const begin = performance.now();
        job.run();
        textureDurations.push(performance.now() - begin);
      }
    }
    ctx.clearRect(0, 0, width, height);
    const progress = still ? 1 : Math.min(1, (performance.now() - colorAt) / 900);
    const color = dark ? "#f4f5fa" : atmosphereColor(progress, 1, [previousColor, projectColor, projectColor]);
    // All scene sprites remain monochrome; tint the composed atmosphere only once.
    for (const star of stars) {
      const x = star.x * width,
        y = star.y * Math.min(height * 0.46, 410);
      const nearBody = planets.some((p) => Math.hypot(x - p.x, y - p.y) < p.sprite.radius * 1.1);
      if (!nearBody)
        atlas.draw(
          ctx,
          x,
          y,
          0.5,
          0.30 + 0.25 * (0.5 + 0.5 * Math.sin(clock * star.speed + star.phase)),
          star.phase > 5.6 ? "+" : ".",
        );
    }
    // Multiple nested orbital paths, anchored to the celestial system rather than random rings.
    const gas = planets[1], saturn = planets[0];
    const wide = width >= 1100;
    const path = (x:number,y:number,rx:number,ry:number,tilt:number,opacity:number) => {
      const co=Math.cos(tilt),si=Math.sin(tilt),n=Math.max(38,Math.ceil(rx*2*Math.PI/7));
      for(let i=0;i<n;i++){
        const a=i/n*Math.PI*2, u=Math.cos(a)*rx,v=Math.sin(a)*ry;
        atlas.draw(ctx,x+u*co-v*si,y+u*si+v*co,.40,opacity,'.');
      }
    };
    const orbitR = gas.sprite.radius*(wide?1.85:1.65), orbitY = orbitR*.47;
    path(gas.x,gas.y,orbitR,orbitY,-.15,.86);
    path(gas.x,gas.y,orbitR*1.35,orbitY*1.35,-.15,.55);
    path(gas.x,gas.y,orbitR*1.7,orbitY*1.7,-.15,.38);
    path(saturn.x,saturn.y,saturn.sprite.radius*2.65,saturn.sprite.radius*.85,-.34,.32);
    const placements=planets.map((p,i)=>{
      const t=clock*settings.orbitalSpeed;
      if(i===2){const a=t*.28+4.7,u=Math.cos(a)*orbitR,v=Math.sin(a)*orbitY;return {p,x:p.x+u*Math.cos(-.15)-v*Math.sin(-.15),y:p.y+u*Math.sin(-.15)+v*Math.cos(-.15),depth:Math.sin(a)};}
      const drift=t*.18+p.phase;
      return {p,x:p.x+Math.sin(drift)*p.sprite.radius*.16,y:p.y+Math.cos(drift)*p.sprite.radius*.085,depth:0};
    }).sort((a,b)=>a.depth-b.depth);
    for(const {p,x,y} of placements) blend(p.sprite,x,y,still?clock+p.sprite.interval:clock);
    // A small orbiting moon reinforces the movement on the left side.
    const a=clock*.30*settings.orbitalSpeed+1.4;
    atlas.draw(ctx,saturn.x+Math.cos(a)*saturn.sprite.radius*2.65,saturn.y+Math.sin(a)*saturn.sprite.radius*.85,.9,.85,'o');
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "source-over";
    // Very soft atmospheric tint, behind the ASCII marks, limited to the upper corners.
    ctx.globalCompositeOperation = 'destination-over';
    for(const p of [saturn,gas]){
      const radius=p.sprite.radius*3.2;
      const wash=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,radius);
      wash.addColorStop(0,dark?'#8298c812':color+'13');wash.addColorStop(1,dark?'#8298c800':color+'00');
      ctx.fillStyle=wash;ctx.fillRect(p.x-radius,p.y-radius,radius*2,radius*2);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const c of clouds) {
      const w = c.sprite.current.width;
      const period = width + w;
      const x =
        ((((c.x + clock * settings.cloudSpeed * c.speed + w / 2) % period) + period) % period) -
        w / 2;
      const y = c.y + (still ? 0 : Math.sin(clock * 0.12 + c.speed) * 2);
      tint(c.sprite.current, dark ? "#727e94" : "#888e95");
      tint(c.sprite.previous, dark ? "#727e94" : "#888e95");
      blend(c.sprite, x, y, still ? clock + c.sprite.interval : clock);
      // Periodic duplicates enter before their partner leaves: no empty wrap interval.
      if (x - w / 2 < 0) blend(c.sprite, x + period, y, still ? clock + c.sprite.interval : clock);
      if (x + w / 2 > width)
        blend(c.sprite, x - period, y, still ? clock + c.sprite.interval : clock);
    }
    // Tinting uses source-in without per-glyph colour strings or atlas rebuilds.
    exclude(ctx);
    if (cityDirty) {
      cityCtx.clearRect(0, 0, width, height);
      cityCtx.globalAlpha = dark ? Math.min(1,settings.skylineOpacity*1.24) : settings.skylineOpacity;
      cityCtx.drawImage(city.image.canvas, 0, height - city.height, width, city.image.height);
      exclude(cityCtx);
      cityDirty = false;
    }
    if (clock >= nextWindows) {
      const c = colored.ctx;
      winCtx.clearRect(0, 0, width, height);
      winCtx.globalAlpha = 1;
      if (dark) {
        // Paint directly onto the topmost artwork canvas, without tinting a glyph mask.
        // Window brightness is intentionally stronger than the grey building texture.
        winCtx.save();
        winCtx.translate(0, height - city.height);
        paintNightWindows(winCtx, city, clock, cityAtlas, Math.min(1, settings.skylineOpacity * 1.8));
        winCtx.restore();
      } else {
        winCtx.globalAlpha = settings.skylineOpacity;
        c.clearRect(0,0,width,height);c.save();c.translate(0,height-city.height);
        paintWindows(c,city,clock,cityAtlas);c.restore();tint(colored,'#59616b');
        winCtx.drawImage(colored.canvas,0,0,width,height);
      }
      exclude(winCtx);
      nextWindows = clock + 0.14;
    }
    if (onStats) {
      durations.push(performance.now() - start);
      frameCount++;
      if (now - statsAt > 1000) {
        const sorted = [...durations].sort((a, b) => a - b);
        onStats({
          fps: intervals.length
            ? 1000 / (intervals.reduce((a, b) => a + b, 0) / intervals.length)
            : 0,
          mean: durations.reduce((a, b) => a + b, 0) / durations.length,
          p95: sorted[Math.floor(sorted.length * 0.95)] || 0,
          texture: textureDurations.length
            ? textureDurations.reduce((a, b) => a + b, 0) / textureDurations.length
            : 0,
          glyphs:
            planets.reduce((n, p) => n + p.sprite.cells.length, 0) +
            clouds.reduce((n, c) => n + c.sprite.cells.length, 0),
          reduced: scheduler.isReduced(),
        });
        durations.length = textureDurations.length = intervals.length = 0;
        frameCount = 0;
        statsAt = now;
      }
    }
  }
  const scheduler = createScheduler(frame);
  window.addEventListener(ACCENT, onAccent);
  // Theme changes also invalidate cached sprites and skyline in reduced-motion mode.
  const themeObserver = new MutationObserver(() => {
    const next = document.documentElement.dataset.theme === 'dark';
    if(next === dark) return;
    dark = next;
    needsLayout = true;
    scheduler.refresh();
  });
  themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const resize = () => {
    needsLayout = true;
    scheduler.refresh();
  };
  const scroll = () => {
    needsMask = true;
    if (scheduler.isReduced()) scheduler.refresh();
  };
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", scroll, { passive: true });
  const observer = new ResizeObserver(() => {
    needsMask = true;
    scheduler.refresh();
  });
  const main = document.querySelector("main");
  if (main) observer.observe(main);
  document.fonts.ready.then(() => {
    if (!disposed) resize();
  });
  return {
    update(next: Settings) {
      settings = next;
      needsLayout = true;
      scheduler.refresh();
    },
    stop() {
      disposed = true;
      window.removeEventListener(ACCENT, onAccent);
      scheduler.stop();
      observer.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", scroll);
    },
  };
}
