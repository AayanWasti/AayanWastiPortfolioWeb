import CarouselTuning from "../carousel/CarouselTuning";
import { useState } from "react";
import { copyDefaults, type Settings, type PlanetKind } from "./settings";
import type { RenderStats } from "./renderer";
type Props = {
  settings: Settings;
  onChange: (settings: Settings) => void;
  stats: RenderStats | null;
};
type NumericKey = { [K in keyof Settings]: Settings[K] extends number ? K : never }[keyof Settings];
export default function DevControls({ settings, onChange, stats }: Props) {
  const [open, setOpen] = useState(false);
  const range = (
    label: string,
    key: NumericKey,
    min: number,
    max: number,
    step: number,
    unit = "",
  ) => (
    <label className="observatory-control" key={key}>
      <span>
        {label}
        <output>
          {settings[key].toFixed(step < 1 ? 2 : 0)}
          {unit}
        </output>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={settings[key]}
        onChange={(event) => onChange({ ...settings, [key]: Number(event.target.value) })}
      />
    </label>
  );
  return (
    <aside className="observatory-dev" aria-label="Development artwork controls">
      <button
        className="observatory-toggle"
        aria-expanded={open}
        aria-controls="observatory-controls"
        onClick={() => setOpen(!open)}
      >
        Observatory {open ? "−" : "+"}
      </button>
      {open && (
        <div className="observatory-controls" id="observatory-controls">
          <div className="observatory-panel-heading">
            <strong>Atmosphere studio</strong>
            <span>Development only</span>
          </div>
          <p className="observatory-stats" role="status">
            {stats
              ? `${stats.fps.toFixed(0)} FPS · draw ${stats.mean.toFixed(1)} ms · p95 ${stats.p95.toFixed(1)} ms · texture ${stats.texture.toFixed(1)} ms${stats.reduced ? " · reduced motion" : ""}`
              : "Measuring renderer…"}
          </p>
          <CarouselTuning />
          <details open>
            <summary>Character & light</summary>
            {range("Character size", "characterSize", 4, 9, 0.2, " px")}
            {range("Character density", "density", 0.8, 1.45, 0.01)}
            {range("Light azimuth", "lightAzimuth", -80, 80, 1, "°")}
            {range("Light elevation", "lightElevation", -75, 75, 1, "°")}
            {range("Contrast", "contrast", 0.5, 2, 0.05)}
          </details>
          <details>
            <summary>Planets</summary>
            {(["saturn", "gas", "terrestrial"] as PlanetKind[]).map((kind) => (
              <fieldset key={kind}>
                <legend>
                  {kind === "gas"
                    ? "Gas giant"
                    : kind === "saturn"
                      ? "Ringed planet"
                      : "Terrestrial planet"}
                </legend>
                {(["size", "x", "y"] as const).map((key) => (
                  <label className="observatory-control" key={key}>
                    <span>
                      {key === "size" ? "Size" : `${key.toUpperCase()} offset`}
                      <output>
                        {settings.planets[kind][key]}
                        {key === "size" ? "×" : "%"}
                      </output>
                    </span>
                    <input
                      aria-label={`${kind} ${key}`}
                      type="range"
                      min={key === "size" ? 0.5 : -30}
                      max={key === "size" ? 1.6 : 30}
                      step={key === "size" ? 0.05 : 1}
                      value={settings.planets[kind][key]}
                      onChange={(event) =>
                        onChange({
                          ...settings,
                          planets: {
                            ...settings.planets,
                            [kind]: {
                              ...settings.planets[kind],
                              [key]: Number(event.target.value),
                            },
                          },
                        })
                      }
                    />
                  </label>
                ))}
              </fieldset>
            ))}
          </details>
          <details>
            <summary>Clouds & skyline</summary>
            {range("Cloud size", "cloudSize", 0.5, 1.7, 0.05)}
            {range("Cloud density", "cloudDensity", 0.4, 1.6, 0.05)}
            {range("Cloud speed", "cloudSpeed", 0, 20, 0.5, " px/s")}
            {range("Skyline height", "skylineHeight", 140, 450, 5, " px")}
            {range("Skyline opacity", "skylineOpacity", 0.1, 1, 0.05)}
          </details>
          <details>
            <summary>Time & colour</summary>
            {range("Orbital speed", "orbitalSpeed", 0, 3, 0.05)}
            {range("Animation speed", "animationSpeed", 0, 3, 0.05)}
            {range("Colour transition", "transitionDuration", 8, 120, 1, " s")}
            <div className="observatory-palette">
              {settings.palette.map((color, i) => (
                <label key={i}>
                  Tone {i + 1}
                  <input
                    type="color"
                    aria-label={`Palette tone ${i + 1}`}
                    value={color}
                    onChange={(event) =>
                      onChange({
                        ...settings,
                        palette: settings.palette.map((c, j) => (j === i ? event.target.value : c)),
                      })
                    }
                  />
                </label>
              ))}
            </div>
          </details>
          <button className="observatory-reset" onClick={() => onChange(copyDefaults())}>
            Reset to defaults
          </button>
          <p className="observatory-panel-note">
            Changes are temporary. Defaults return on reload. Frame timings measure CPU submission,
            not GPU completion.
          </p>
        </div>
      )}
    </aside>
  );
}
