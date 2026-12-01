# Observatory portfolio — V3

Updated from the supplied `src.zip`. The original orbital carousel and React/TypeScript/Vite structure are preserved. Nothing was pushed or deployed to GitHub.

## Windows: run locally

Extract the ZIP into a new folder, open that folder in PowerShell, and run (Node 24 recommended):

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. `npm run dev` automatically runs the asset importer first. The importer copies 13 original PNGs and five original Markdown case studies from the public repository `AayanWasti/AayanWastiPortfolioWeb`, pinned to commit `6adc713fa73ef1448fd030327a00412882044c62`. Internet access to GitHub is required the first time. You can retry with `npm run import-assets`. Existing nonempty local copies are retained. Remote images and Markdown are also a fallback at runtime. If GitHub is inaccessible, the site shows an explicit offline message rather than inventing screenshots or case studies. The asset files are not bundled in this ZIP because outbound downloads were blocked in the editing environment.

If you already have the old portfolio cloned, you can also copy `public/projects` into this project's `public/projects` and the five Markdown files from `src/content/projects/` into this project's `public/case-studies/` manually. This avoids GitHub downloading at runtime.

## Changes

- Desktop and ordinary mobile homepage fits the viewport with no page scroll. Extremely short screens can scroll inside the foreground to preserve access to content. Case-study dialogs and the development tuning panel scroll independently.
- Revised stylized ASCII shading, distinct ring bands with depth occlusion, rotating textures, changing ring orientation, visible dotted paths, moving companion body, and stars. Fixed invalid chained colour transitions and kept accent synchronization with the carousel.
- Lower clouds placed above the skyline, separate from the coloured celestial scene.
- Project covers use the previous site's original screenshots/artwork, and case studies use the original Markdown files. All five project summaries, roles, dates, technologies and links are preserved from the older repository. The Career-Ops image is original editorial artwork, not a product screenshot.
- Actual GitHub, LinkedIn and email destinations from the older site; no invented links.
- Standalone Vite configuration and page metadata. Development controls remain available in dev mode.

## Validation

`tsc --noEmit` passed against the supplied TypeScript dependencies. In an offline Chromium test using the transpiled source and supplied prebundled React modules, document dimensions matched the viewport at 1440×900, 1280×720, 390×844 and 320×568; the carousel advanced to HealthBot, the project dialog opened, and the sky changed between frames. No browser JavaScript errors were observed in that test. Real GitHub assets and fonts were unavailable in that environment. The Vite production build could not run there because the uploaded dependency tree contained Windows native binaries, not Linux ones, and internet access was unavailable to install replacements. On your Windows machine, run `npm run build` after installing dependencies to check the production build.
