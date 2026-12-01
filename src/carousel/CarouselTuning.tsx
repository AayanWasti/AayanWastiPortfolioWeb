import { useState } from "react";
import { defaults, tuning, TUNE } from "./motion";
import { projects } from "./projects";
export default function CarouselTuning() {
  const [, render] = useState(0);
  const update = () => {
    window.dispatchEvent(new Event(TUNE));
    render((n) => n + 1);
  };
  const ranges: Record<keyof typeof defaults, [number, number, number]> = {
    radius: [120, 360, 5],
    ellipse: [0, 100, 2],
    tilt: [0, 40, 1],
    perspective: [500, 1800, 50],
    scale: [0.7, 1.2, 0.05],
    spacing: [0.6, 1.3, 0.05],
    opacity: [0.2, 1, 0.05],
    stiffness: [40, 220, 5],
    damping: [0.8, 1.6, 0.05],
    sensitivity: [0.001, 0.01, 0.001],
    speed: [0.4, 2, 0.1],
    path: [0, 0.5, 0.05],
  };
  return (
    <details>
      <summary>Project orbit</summary>
      {(Object.keys(defaults) as (keyof typeof defaults)[]).map((key) => (
        <label className="observatory-control" key={key}>
          <span>
            {key}
            <output>{tuning[key]}</output>
          </span>
          <input
            aria-label={"Carousel " + key}
            type="range"
            min={ranges[key][0]}
            max={ranges[key][1]}
            step={ranges[key][2]}
            value={tuning[key]}
            onChange={(e) => {
              tuning[key] = Number(e.target.value);
              update();
            }}
          />
        </label>
      ))}
      {projects.map((p) => (
        <label className="observatory-control" key={p.id}>
          {p.name}
          <input
            type="color"
            aria-label={p.name + " accent"}
            value={p.accent}
            onChange={(e) => {
              p.accent = e.target.value;
              update();
            }}
          />
        </label>
      ))}
      <button
        className="observatory-reset"
        onClick={() => {
          Object.assign(tuning, defaults);
          ["#558c72", "#398ac3", "#6675b6", "#388f95", "#b88b50"].forEach(
            (c, i) => (projects[i].accent = c),
          );
          update();
        }}
      >
        Reset carousel defaults
      </button>
    </details>
  );
}
