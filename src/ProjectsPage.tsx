import { useEffect, useRef, type ReactNode } from 'react';
import { projects, type Project } from './carousel/projects';
import ProjectImage from './carousel/ProjectImage';
import ProjectDetails from './carousel/ProjectDetails';
import './projects-page.css';
import './favourites.css';

const projectUrl = (p: Project) => `#projects/${p.slug}`;

function ArchiveCard({ project: p }: { project: Project }) {
  const primaryLink = p.links[0];
  const alt = `${p.name} — AI-generated concept artwork`;
  return <article className="archive-card">
    <a className="archive-cover-link" href={projectUrl(p)} aria-label={`Read about ${p.name}`}>
      <div className={`archive-cover archive-cover-${p.slug}`} style={{backgroundColor: `${p.accent}22`}}>
        <ProjectImage key={p.galleryCover} path={p.galleryCover} alt={alt}/>
        <span className="archive-year">{p.year}</span>
      </div>
    </a>
    <div className="archive-meta">{p.status}</div>
    <div className="archive-card-heading">
      <h2><a href={projectUrl(p)}>{p.name}</a></h2>
      {primaryLink && <a className="archive-external" href={primaryLink.url} target="_blank" rel="noreferrer">{primaryLink.label} <span aria-hidden="true">↗</span></a>}
    </div>
    <p className="archive-description">{p.summary}</p>
  </article>;
}

export default function ProjectsPage({ slug, themeToggle, favourites = false }: {slug?: string; themeToggle: ReactNode; favourites?: boolean}) {
  const scroller = useRef<HTMLDivElement>(null);
  const selected = projects.find(p => p.slug === slug);
  const index = projects.findIndex(p => p.slug === slug);
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
    document.title = favourites ? 'Favourites · Aayan Wasti' : selected ? `${selected.name} · Aayan Wasti` : 'Projects · Aayan Wasti';
  }, [selected, slug, favourites]);
  return <div className="archive-page" ref={scroller}>
    <div className="archive-shell">
      <header className="archive-header">
        <a className="archive-owner" href="#top">Aayan Wasti</a>
        <nav aria-label="Primary navigation">
          <a href="#top">Home</a>
          <a href="#projects" aria-current={!favourites ? "page" : undefined}>Projects</a>
          <a href="#favourites" aria-current={favourites ? "page" : undefined}>Favourites</a>
          {themeToggle}
        </nav>
      </header>
      <main className={`archive-main${slug ? ' archive-detail' : ''}`}>
        {favourites ? <section className="favourites-construction" aria-labelledby="construction-title">
          <div className="favourites-ghost" aria-hidden="true">
            <div className="archive-intro"><h1>Favourites</h1><p>A little collection of things worth revisiting.</p></div>
            <div className="favourites-ghost-grid">
              {['Books', 'Films', 'Writing', 'Discoveries'].map((category, i) => <div className="favourites-ghost-entry" key={category}>
                <div className={`favourites-ghost-art ghost-art-${i}`}><span/><span/><span/></div>
                <h2>{category}</h2><div className="ghost-line"/><div className="ghost-line short"/>
              </div>)}
            </div>
          </div>
          <div className="favourites-veil" aria-hidden="true"/>
          <div className="favourites-message">
            <div className="favourites-orbit" aria-hidden="true"><div className="favourites-orbit-ring"/><div className="favourites-orbit-ring second"/><div className="favourites-orbit-core"/><div className="favourites-orbit-satellite"><span/></div></div>
            <p className="favourites-kicker"><span/> ARCHIVE IN PROGRESS</p>
            <h1 id="construction-title">Page under construction.</h1>
            <p className="favourites-note">A few things are still finding their orbit.</p>
            <p className="favourites-subnote">A collection of things I love, coming soon.</p>
            <a className="favourites-return" href="#top">← Back to the observatory</a>
          </div>
        </section> : selected ? <>
          <a className="archive-back" href="#projects">← All projects</a>
          <ProjectDetails project={selected}/>
          <nav className="archive-project-nav" aria-label="More projects">
            {index > 0 ? <a href={projectUrl(projects[index-1])}>← {projects[index-1].name}</a> : <span/>}
            {index < projects.length-1 && <a href={projectUrl(projects[index+1])}>{projects[index+1].name} →</a>}
          </nav>
        </> : slug ? <section className="archive-missing"><h1>Project not found</h1><a href="#projects">← All projects</a></section> : <>
          <section className="archive-intro" aria-labelledby="archive-title">
            <h1 id="archive-title">Projects</h1>
            <p>Software I've built, experiments I've learned from, and contributions to open source.</p>
          </section>
          <div className="archive-grid">{projects.map(p => <ArchiveCard key={p.id} project={p}/>)}</div>
        </>}
        <footer className="archive-footer"><span>© {new Date().getFullYear()} Aayan Wasti</span><button type="button" onClick={() => scroller.current?.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'})}>Back to top ↑</button></footer>
      </main>
    </div>
  </div>;
}
