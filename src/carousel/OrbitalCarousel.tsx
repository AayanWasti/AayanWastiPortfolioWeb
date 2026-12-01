import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { projects } from "./projects";
import ProjectCard from "./ProjectCard";
import CarouselControls from "./CarouselControls";
import { pose, spring, mod, tuning, TUNE, accent } from "./motion";
import "./carousel.css";
import MobileCarousel from "./MobileCarousel";

const MOBILE_QUERY = "(max-width: 760px), (pointer: coarse) and (max-width: 950px) and (max-height: 520px)";
function subscribeMobile(callback: () => void) {
  const query = window.matchMedia(MOBILE_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function isMobile() { return window.matchMedia(MOBILE_QUERY).matches; }

export default function OrbitalCarousel() {
  const mobile = useSyncExternalStore(subscribeMobile, isMobile, () => false);
  return mobile ? <MobileCarousel /> : <DesktopOrbitalCarousel />;
}

function DesktopOrbitalCarousel() {
  const ref = useRef<HTMLDivElement>(null);
  const go = useRef<(by: number) => void>(() => {});
  const select = useRef<(i: number) => void>(() => {});
  const [active, setActive] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const el = element;
    const cards = [...el.querySelectorAll<HTMLButtonElement>(".orbit-card")];
    let x = 0,
      v = 0,
      target = 0,
      raf = 0,
      last = 0,
      visible = true,
      drag = false,
      moved = false,
      startX = 0,
      startY = 0,
      prevX = 0,
      prevTime = 0,
      width = el.clientWidth,
      wheelTimer = 0,
      settled = -1;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    function paint() {
      cards.forEach((card, i) => {
        const p = pose(i, x, cards.length, width);
        card.style.transform = `translate(-50%,-50%) perspective(${tuning.perspective}px) translate3d(${p.x}px,${p.y}px,${p.z}px) rotateY(${p.rotate}deg) scale(${p.scale})`;
        card.style.backgroundColor = projects[i].accent;
        card.style.opacity = String(p.opacity);
        card.style.zIndex = String(Math.round(p.depth * 100));
        card.tabIndex = mod(Math.round(x), cards.length) === i ? 0 : -1;
      });
      el.style.setProperty("--orbit-path", String(tuning.path));
    }
    function finish() {
      const i = mod(Math.round(x), cards.length);
      if (settled !== i) {
        settled = i;
        setActive(i);
        accent(projects[i].accent);
      }
    }
    function tick(now: number) {
      raf = 0;
      const dt = Math.min((now - last) / 1000, 0.04) * tuning.speed;
      last = now;
      if (reduce.matches) {
        x = target;
        v = 0;
      } else if (!drag) {
        const next = spring(x, v, target, dt);
        x = next.x;
        v = next.v;
      }
      paint();
      if (!drag && Math.abs(x - target) < 0.001 && Math.abs(v) < 0.01) {
        x = target;
        v = 0;
        paint();
        finish();
        return;
      }
      if (!document.hidden && visible && !drag) raf = requestAnimationFrame(tick);
    }
    function kick() {
      if (!raf && !document.hidden && visible) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }
    function move(by: number) {
      target = Math.round(target) + by;
      kick();
    }
    go.current = move;
    select.current = (i) => {
      if (moved) {
        moved = false;
        return;
      }
      window.location.hash = `projects/${projects[i].slug}`;
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = true;
      moved = false;
      startX = prevX = e.clientX;
      startY = e.clientY;
      prevTime = e.timeStamp;
      cancelAnimationFrame(raf);
      raf = 0;
      v = 0;
    };
    const pointerMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - startX,
        dy = e.clientY - startY;
      if (!moved && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        drag = false;
        target = Math.round(x);
        kick();
        return;
      }
      if (Math.abs(dx) > 5) {
        moved = true;
        el.setPointerCapture(e.pointerId);
      }
      if (!moved) return;
      const change = -(e.clientX - prevX) * tuning.sensitivity;
      const dt = Math.max(0.008, (e.timeStamp - prevTime) / 1000);
      v = v * 0.4 + (change / dt) * 0.6;
      x += change;
      target = x;
      prevX = e.clientX;
      prevTime = e.timeStamp;
      paint();
    };
    const up = () => {
      if (!drag) return;
      drag = false;
      target = Math.round(x + Math.max(-1.2, Math.min(1.2, v * 0.16)));
      kick();
    };
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      target += e.deltaX * (e.deltaMode === 1 ? 16 : 1) * tuning.sensitivity * 0.5;
      kick();
      clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        target = Math.round(target);
        kick();
      }, 130);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        move(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    const wake = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!document.hidden && visible) kick();
    };
    const resize = new ResizeObserver(() => {
      width = el.clientWidth;
      paint();
    });
    resize.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    io.observe(el);
    const tune = () => {
      paint();
      accent(projects[mod(Math.round(x), cards.length)].accent);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", pointerMove);
    window.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener(TUNE, tune);
    reduce.addEventListener("change", wake);
    paint();
    finish();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(wheelTimer);
      resize.disconnect();
      io.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", pointerMove);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener(TUNE, tune);
      reduce.removeEventListener("change", wake);
    };
  }, []);
  const p = projects[active];
  return (
    <section
      id="projects"
      className="orbital-carousel"
      aria-label="Project carousel"
      aria-roledescription="carousel"
    >
      <div
        className="orbit-scene"
        ref={ref}
        tabIndex={0}
        aria-label="Projects. Use left and right arrow keys or drag to navigate."
      >
        <div className="orbit-path" aria-hidden="true">
          {Array.from({ length: 70 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${50 + 47 * Math.cos((i / 70) * Math.PI * 2)}%`,
                top: `${50 + 28 * Math.sin((i / 70) * Math.PI * 2)}%`,
              }}
            >
              ·
            </i>
          ))}
        </div>
        {projects.map((project, i) => (
          <ProjectCard key={project.id} project={project} onClick={() => select.current(i)} />
        ))}
      </div>
      <div className="orbit-caption">
        <div>
          <h2>
            {p.name} {p.year && <small>{p.year}</small>}
          </h2>
          {p.description && <p>{p.description}</p>}
          <a className="orbit-details" href={`#projects/${p.slug}`}>
            Read case study ↗
          </a>
        </div>
        <CarouselControls active={active} count={projects.length} move={(by) => go.current(by)} />
      </div>
    </section>
  );
}
