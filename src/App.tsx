import { useEffect, useLayoutEffect, useState } from 'react';
import OrbitalCarousel from './carousel/OrbitalCarousel';
import Observatory from './observatory/Observatory';
import ProjectsPage from './ProjectsPage';

type Theme = 'light' | 'dark';
const THEME_KEY = 'observatory-theme';
function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* Storage may be unavailable. */ }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function currentRoute() {
  return window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '');
}

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const dark = theme === 'dark';
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
  return <button type="button" className="theme-toggle" aria-label={label} title={label} onClick={onToggle}>
    {dark ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 14.1A9 9 0 0 1 9.9 3.2 9 9 0 1 0 20.8 14.1Z"/></svg>}
  </button>;
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [route, setRoute] = useState(currentRoute);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* Optional persistence. */ }
  }, [theme]);
  useEffect(() => {
    const update = () => setRoute(currentRoute());
    window.addEventListener('hashchange', update);
    update();
    return () => window.removeEventListener('hashchange', update);
  }, []);
  const isProjects = route === 'projects' || route.startsWith('projects/');
  const isFavourites = route === 'favourites';
  const toggle = <ThemeToggle theme={theme} onToggle={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}/>;
  useEffect(() => {
    if (!isProjects && !isFavourites) document.title = 'Aayan Wasti';
  }, [isProjects, isFavourites]);
  if (isFavourites) return <ProjectsPage key={route} favourites themeToggle={toggle}/>;
  if (isProjects) return <ProjectsPage key={route} slug={route.split('/')[1]} themeToggle={toggle}/>;
  return <div className="site" id="top">
    <Observatory/>
    <header className="site-header">
      <a className="name" href="#top">Aayan Wasti</a>
      <nav aria-label="Primary navigation"><a href="#projects">Projects</a><a href="#favourites">Favourites</a>{toggle}</nav>
    </header>
    <main>
      <section className="intro">
        <p>I'm a software engineer and a student at McMaster University.</p>
        <p>Previously, I interned at <a href="https://www.vfairs.com/" target="_blank" rel="noreferrer">vFairs</a>, testing AI-powered software and improving its reliability. I also co-founded AIHealth and built <a href="#projects/healthbot">HealthBot</a>. Currently, I'm building <a href="https://placdai.com" target="_blank" rel="noreferrer">PlacdAI</a>, an AI-powered interior design platform.</p>
        <p className="socials">You can find me on <a href="https://github.com/AayanWasti" target="_blank" rel="noreferrer">GitHub</a> and <a href="https://ca.linkedin.com/in/aayan-wasti-a890b8269" target="_blank" rel="noreferrer">LinkedIn</a>, or reach me via <a href="mailto:saayanw008@gmail.com">email</a>.</p>
      </section>
      <OrbitalCarousel/>
      <footer><span>© {new Date().getFullYear()} Aayan Wasti</span></footer>
    </main>
  </div>;
}
