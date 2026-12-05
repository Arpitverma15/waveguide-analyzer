**Live demo:** https://waveguide-analyzer-2.vercel.app/

Interactive tool to compute cutoff frequencies and visualise TE/TM field lines in a parallel-plate waveguide.
# Interactive Waveguide Mode Analyzer and Cutoff-Frequency Predictor

Parallel-plate waveguide (plates at y = 0 and y = b, lossless dielectric εr, μr, wave in +z).
The app computes cutoff frequencies for every mode, draws animated E and H field lines in the y–z plane,
compares modes, and offers design tools. The field section shows three plots at the same phase: **E only**, **H only** and **E and H together**.
A field that points along x (E for TE, H for TM) is drawn with ⊗ / ⊙ symbols and a colour map; a field that lies in the y–z plane is drawn as continuous field lines with direction arrows. TE (E along x, n ≥ 1) and TM (E in the y–z plane, n ≥ 0) are both supported.

## Folder structure

```
waveguide-analyzer/
├── frontend/            <- the website (static files, no build step)
│   ├── index.html
│   ├── style.css
│   └── app.js           <- UI + instant client-side physics + canvas plots
├── backend/             <- reference physics engine
│   ├── physics.js       <- cutoff, beta, alpha, impedances, field functions (Node, no dependencies)
│   └── test.js          <- automated checks (npm test)
├── api/                 <- Vercel serverless endpoints (thin wrappers around backend/physics.js)
│   ├── analyze.js       <- GET /api/analyze
│   ├── fields.js        <- GET /api/fields
│   └── health.js        <- GET /api/health
├── vercel.json          <- tells Vercel to serve frontend/ as the site
└── package.json
```


backend logic lives in `backend/` and `api/` just exposes it over HTTP.

## How frontend and backend relate

* The frontend computes everything itself, so sliders update instantly and the site works offline
  (you can double-click `frontend/index.html`).
* The backend is the reference implementation of the same formulas. The button **"Verify with backend API"**
  sends your current inputs to `/api/analyze` and compares its answer with the frontend's. It only works when
  the site is served together with the API (`vercel dev` or a deployment).
* The physics is therefore written twice (frontend/app.js and backend/physics.js). If you change a formula,
  change both and run `npm test`.



## Field plots

* The three plots (E, H, E + H) are drawn on canvases in `frontend/app.js` (`drawView`). Field lines are traced numerically (`streamlines`) in true physical proportions, and the line pattern moves with the wave when animated.
* TE: E = Ex is shown with symbols and colour, H = (Hy, Hz) as lines. TM: H = Hx is shown with symbols and colour, E = (Ey, Ez) as lines.
* Sign convention check: for every mode E × H points along +z. `npm test` verifies this (Case 8) and that the TE fields satisfy Faraday's law (Case 9).

## Physics summary

* Cutoff: f_c = n / (2b√(με)); a mode propagates when f > f_c.
* β = √(k² − (nπ/b)²), λg = 2π/β, vp = v/√(1 − (f_c/f)²), vg = v·√(1 − (f_c/f)²).
* Below cutoff: α = √((nπ/b)² − k²) and all fields decay as e^(−αz).
* The statement "y-polarized TEn" is contradictory for plates normal to y (a TE field is along x; a y-directed E is TM),
  so the app offers both TE and TM.

