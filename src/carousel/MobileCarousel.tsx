import { useEffect, useRef, useState } from 'react';
import { projects } from './projects';
import ProjectImage from './ProjectImage';
import { accent } from './motion';
import './mobile-carousel.css';

// Native scroll snapping keeps horizontal swipes smooth on iOS and Android.
export default function MobileCarousel() {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const frame = useRef(0);
  const p = projects[active];

  function syncActive() {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = track.current;
      if (!el) return;
      const cards = Array.from(el.querySelectorAll<HTMLElement>('.mobile-project-card'));
      const left = el.getBoundingClientRect().left;
      let closest = 0;
      let distance = Infinity;
      cards.forEach((card, index) => {
        const d = Math.abs(card.getBoundingClientRect().left - left);
        if (d < distance) { distance = d; closest = index; }
      });
      activeRef.current = closest;
      setActive(closest);
    });
  }

  function go(index: number, smooth = true) {
    const el = track.current;
    if (!el) return;
    const target = Math.max(0, Math.min(projects.length - 1, index));
    const card = el.querySelectorAll<HTMLElement>('.mobile-project-card')[target];
    if (!card) return;
    const left = card.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft;
    el.scrollTo({left, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant'});
  }

  useEffect(() => {
    accent(projects[active].accent);
  }, [active]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const observer = new ResizeObserver(() => go(activeRef.current, false));
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame.current); };
  }, []);

  return <section id="projects" className="mobile-projects" aria-label="Featured projects" aria-roledescription="carousel">
    <div className="mobile-project-track" ref={track} onScroll={syncActive}
      tabIndex={0} aria-label="Swipe or use the arrow keys to browse projects"
      onKeyDown={e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault(); go(active + (e.key === 'ArrowRight' ? 1 : -1));
        } else if (e.key === 'Home' || e.key === 'End') {
          e.preventDefault(); go(e.key === 'Home' ? 0 : projects.length - 1);
        }
      }}>
      {projects.map((project, i) => <a key={project.id} className="mobile-project-card"
        href={`#projects/${project.slug}`} aria-label={`Read ${project.name} case study`}
        tabIndex={active === i ? 0 : -1} style={{backgroundColor: project.accent}}>
        <ProjectImage path={project.galleryCover} alt={`${project.name} — conceptual cover artwork`}/>
      </a>)}
    </div>
    <div className="mobile-project-copy" aria-live="polite" aria-atomic="true">
      <div className="mobile-project-heading">
        <h2><a href={`#projects/${p.slug}`}>{p.name}</a></h2>
        <span>Project · {p.year}</span>
      </div>
      <p>{p.summary}</p>
      <div className="mobile-project-links">
        <a href={`#projects/${p.slug}`}>Read case study <span aria-hidden="true">→</span></a>
        {p.links[0] && <a href={p.links[0].url} target="_blank" rel="noreferrer">{p.links[0].label} <span aria-hidden="true">↗</span></a>}
      </div>
    </div>
    <div className="mobile-project-controls">
      <button type="button" className="mobile-project-arrow" disabled={active === 0} onClick={() => go(active - 1)} aria-label="Previous project">‹</button>
      <div className="mobile-project-dots" aria-label="Select project">
        {projects.map((project, i) => <button key={project.id} type="button" className="mobile-project-dot"
          aria-label={`Show ${project.name}`} aria-current={i === active ? 'true' : undefined} onClick={() => go(i)}><span/></button>)}
      </div>
      <button type="button" className="mobile-project-arrow" disabled={active === projects.length - 1} onClick={() => go(active + 1)} aria-label="Next project">›</button>
    </div>
  </section>;
}
