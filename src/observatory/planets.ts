import {fbm, lightVector, smooth, clamp} from './math';
import {GlyphAtlas, surface, type Surface} from './glyphs';
import type {PlanetKind, Settings} from './settings';
type Cell = {x:number;y:number;nx:number;ny:number;nz:number;ring:boolean;radial:number;edge:number;theta:number};
export interface PlanetSprite {kind:PlanetKind;radius:number;current:Surface;previous:Surface;cells:Cell[];updatedAt:number;interval:number;half:number;geometryAt:number;}
// Orthographic projection of a sphere and a tilted annulus. Both use the same depth buffer.
// The annulus opening stays wider than the globe; the rear arc is occluded, the near arc crosses it.
function geometry(planet:PlanetSprite,atlas:GlyphAtlas,time:number){
 const {radius:r,half,kind}=planet;const cells:Cell[]=[];
 const roll=-0.34+0.085*Math.sin(time*.23), cr=Math.cos(roll),sr=Math.sin(roll);
 const inclination=.31+.07*Math.sin(time*.19),depthScale=Math.sqrt(1-inclination*inclination);
 for(let y=-half;y<=half;y+=atlas.y)for(let x=-half;x<=half;x+=atlas.x){
  const nx=x/r,ny=y/r,dist=nx*nx+ny*ny;const z=dist<1?Math.sqrt(1-dist):-Infinity;
  let cell:Cell|null=dist<1?{x:x+half,y:y+half,nx,ny,nz:z,ring:false,radial:0,edge:smooth(0,.13,z),theta:0}:null;
  if(kind==='saturn'){
   const u=nx*cr+ny*sr,v=(-nx*sr+ny*cr)/inclination,radial=Math.hypot(u,v),depth=v*depthScale;
   // Separate bands with visible gaps, including a Cassini-like division.
   const band=(radial>1.36&&radial<1.60)||(radial>1.67&&radial<1.89)||(radial>1.98&&radial<2.18);
   if(band&&depth>z)cell={x:x+half,y:y+half,nx,ny,nz:depth,ring:true,radial,edge:1,theta:Math.atan2(v,u)};
  }
  if(cell)cells.push(cell);
 }
 planet.cells=cells;planet.geometryAt=time;
}
export function makePlanet(kind:PlanetKind,radius:number,atlas:GlyphAtlas):PlanetSprite{
 const half=Math.ceil(radius*(kind==='saturn'?2.25:1.1)+atlas.size);const size=half*2;
 const p:PlanetSprite={kind,radius,half,current:surface(size,size,atlas.dpr),previous:surface(size,size,atlas.dpr),cells:[],updatedAt:-1,interval:.10,geometryAt:-1};geometry(p,atlas,0);return p;
}
export function paintPlanet(planet:PlanetSprite,atlas:GlyphAtlas,time:number,settings:Settings,dark=false){
 if(planet.kind==='saturn'&&(planet.geometryAt<0||time-planet.geometryAt>.23))geometry(planet,atlas,time);
 [planet.previous,planet.current]=[planet.current,planet.previous];const {ctx,width,height}=planet.current;ctx.clearRect(0,0,width,height);
 const [lx,ly,lz]=lightVector(settings.lightAzimuth,settings.lightElevation);
 const spin=time*(planet.kind==='gas'?.32:planet.kind==='terrestrial'?.40:.24),co=Math.cos(spin),si=Math.sin(spin);
 // Graphic, deliberately non-photorealistic ASCII: legible punctuation, broad bands and highlights.
 const ramp=' .:-=+*#%@';
 for(const c of planet.cells){const {nx,ny,nz}=c;let tone:number,alpha:number;
  if(c.ring){const band=c.radial<1.6?.57:c.radial<1.89?.79:.43;const moving=.09*Math.cos(c.theta*9-time*.7)+.04*Math.sin(c.theta*17+time*.45);tone=band+moving;alpha=.94;}
  else {const rx=nx*co+nz*si,rz=nz*co-nx*si;const light=clamp(nx*lx+ny*ly+nz*lz);const longitude=Math.atan2(rx,rz);const latitude=Math.asin(clamp(ny,-1,1));
   const texture=fbm(rx*2.6+3,ny*2.6+8,rz*2.6+7);let detail=0;
   if(planet.kind==='gas')detail=.20*Math.sin(latitude*20+Math.sin(longitude*2)*.8)+.075*Math.sin(latitude*44+longitude*.55);
   else if(planet.kind==='terrestrial')detail=.26*(smooth(.42,.61,texture)-.5)+.08*Math.sin(longitude*3+latitude*4);
   else detail=.10*Math.sin(latitude*22+Math.sin(longitude*2)*.6);
   tone=dark ? .27+.61*light+detail : .30+.32*(1-light)+detail;
   alpha=dark ? .58+.42*light : .88+.12*light;
  }
  tone=clamp(.48+(tone-.48)*settings.contrast,.06,.95);if(dark&&c.ring)alpha=.80+.19*tone;const char=c.ring?(c.radial<1.60?'=':c.radial<1.89?'+':'-'):ramp[Math.min(ramp.length-1,Math.round(tone*(ramp.length-1)))];
  atlas.draw(ctx,c.x,c.y,tone,alpha*c.edge,char);
 }
 ctx.globalAlpha=1;if(planet.updatedAt<0)planet.previous.ctx.drawImage(planet.current.canvas,0,0,width,height);planet.updatedAt=time;
}
