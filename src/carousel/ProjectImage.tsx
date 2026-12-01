import { useState } from 'react';
import { assetPath, remoteAsset } from './projects';
export default function ProjectImage({path,alt,className}: {path:string;alt:string;className?:string}) {
  const [attempt,setAttempt] = useState(0);
  if(attempt===2) return <span className={`asset-unavailable ${className||''}`}>Image unavailable offline</span>;
  return <img className={className} draggable={false} src={attempt===0?assetPath(path):remoteAsset(path)} alt={alt} onError={()=>setAttempt(n=>Math.min(2,n+1))}/>;
}
