export type PlanetKind = 'saturn' | 'gas' | 'terrestrial';
export interface Settings {
  characterSize: number;
  density: number;
  lightAzimuth: number;
  lightElevation: number;
  contrast: number;
  cloudSize: number;
  cloudDensity: number;
  cloudSpeed: number;
  skylineHeight: number;
  skylineOpacity: number;
  orbitalSpeed: number;
  animationSpeed: number;
  transitionDuration: number;
  palette: string[];
  planets: Record<PlanetKind, { size: number; x: number; y: number }>;
}

export const defaults: Settings = {
  characterSize: 5.4, density: 0.97,
  lightAzimuth: -40, lightElevation: -28, contrast: 0.95,
  cloudSize: 1, cloudDensity: 1, cloudSpeed: 4,
  skylineHeight: 270, skylineOpacity: 0.68,
  orbitalSpeed: 1.1, animationSpeed: 1, transitionDuration: 48,
  palette: ['#729ac9', '#9a8aca', '#ad83bd', '#c18cae'],
  planets: {
    saturn: { size: 1, x: 0, y: 0 },
    gas: { size: 1, x: 0, y: 0 },
    terrestrial: { size: 1, x: 0, y: 0 },
  },
};
export const copyDefaults = (): Settings => structuredClone(defaults);
