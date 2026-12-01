import {useEffect,useState,type ReactNode} from 'react';
import {SOURCE_BASE,type Project} from './projects';
import ProjectImage from './ProjectImage';
// Render original Markdown as React nodes, never inject raw HTML.
function inline(s:string):ReactNode[]{return s.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g).map((p,i)=>{if(p.startsWith('**')&&p.endsWith('**'))return <strong key={i}>{p.slice(2,-2)}</strong>;if(p.startsWith('`')&&p.endsWith('`'))return <code key={i}>{p.slice(1,-1)}</code>;const m=p.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);return m?<a key={i} href={m[2]} target="_blank" rel="noreferrer">{m[1]}</a>:p})}
function Article({body}:{body:string}) {
  const rows=body.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/,'').split(/\r?\n/);const blocks:ReactNode[]=[];
  for(let i=0;i<rows.length;i++){const line=rows[i];if(!line.trim()||line===':::')continue;const key=i;
    if(line.startsWith('```')){const lines:string[]=[];while(++i<rows.length&&!rows[i].startsWith('```'))lines.push(rows[i]);blocks.push(<pre key={key}>{lines.join('\n')}</pre>);continue;}
    const img=line.match(/^!\[(.*?)\]\(\/projects\/(\S+?)(?:\s+"(.*)")?\)$/);if(img){blocks.push(<figure key={key}><ProjectImage path={img[2]} alt={img[1]}/><figcaption>{inline(img[3]||img[1])}</figcaption></figure>);continue;}
    if(line.startsWith('## ')){blocks.push(<h3 key={key}>{line.slice(3)}</h3>);continue;}if(line.startsWith('### ')){blocks.push(<h4 key={key}>{line.slice(4)}</h4>);continue;}
    if(line.startsWith(':::')){blocks.push(<h4 key={key}>{line.replace(/^:::\w+\s*/,'')}</h4>);continue;}
    if(line==='---'){blocks.push(<hr key={key}/>);continue;}blocks.push(<p key={key}>{inline(line)}</p>);
  }return <>{blocks}</>;
}
export default function ProjectDetails({project:p}:{project:Project}){
  const [body,setBody]=useState('');const [failed,setFailed]=useState(false);
  useEffect(()=>{let cancelled=false;setBody('');setFailed(false);const path=`${p.slug}.md`;const load=async(url:string)=>{const r=await fetch(url);if(!r.ok)throw Error();const s=await r.text();if(!s.startsWith('---'))throw Error();return s;};load(`/case-studies/${path}`).catch(()=>load(`${SOURCE_BASE}/src/content/projects/${path}`)).then(s=>{if(!cancelled)setBody(s)}).catch(()=>{if(!cancelled)setFailed(true)});return()=>{cancelled=true}},[p.slug]);
  return <article className="case-study"><div className="case-kicker">{p.status}</div><h2>{p.name}</h2><p className="case-summary">{p.summary}</p><div className="case-meta">{p.period} · {p.role}</div><p className="case-stack">{p.technologies}</p><div className="case-links">{p.links.map(l=><a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}</div><figure><ProjectImage key={p.cover} path={p.cover} alt={p.coverAlt}/><figcaption>{p.coverAlt}</figcaption></figure>{body?<Article body={body}/>:<p>{failed?'The original article could not be loaded.':'Loading the original article…'} <a href={`${SOURCE_BASE}/src/content/projects/${p.slug}.md`} target="_blank" rel="noreferrer">Read the original source ↗</a></p>}</article>;
}
