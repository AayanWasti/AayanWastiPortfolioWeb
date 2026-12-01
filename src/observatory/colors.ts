import {mix,clamp} from './math';
/** Return a hex colour, so interrupted transitions can use their current colour as the next starting point. */
export function atmosphereColor(seconds:number,duration:number,palette:string[]){
 const phase=Math.max(0,seconds)/Math.max(1e-4,duration);const i=Math.floor(phase)%palette.length;const t=(1-Math.cos((phase%1)*Math.PI))/2;const a=palette[i],b=palette[(i+1)%palette.length];
 const channels=[1,3,5].map(offset=>Math.round(clamp(mix(parseInt(a.slice(offset,offset+2),16),parseInt(b.slice(offset,offset+2),16),t),0,255)).toString(16).padStart(2,'0'));return '#'+channels.join('');
}
