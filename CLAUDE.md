# WA County Map Maker — CLAUDE.md

A small local web tool for making stylized maps of **Washington State's 39 counties**. Click counties to mark them "selected" (different color), style the map, and export a transparent PNG at exactly 2160×2160 px.

This is a sibling of the existing US state **Map Maker** project (`..\Map Maker`). Same features, same UI, same export guarantees — just Washington counties instead of US states. If `..\Map Maker\src` exists, **read it first and reuse its UI components, export pipeline, presets/persistence, and styling** rather than rewriting them. Copy code into this project (don't import across folders) and adapt it.

The owner is a senior brand/graphic designer. Output quality matters more than feature count: clean geometry, crisp anti-aliased edges, predictable stroke weights, and exports that drop straight into Figma / Photoshop / After Effects.

Full plan and milestones: see `PLAN.md`. Work through it milestone by milestone and keep its checkboxes up to date.

## Stack (decided — don't swap without asking)

- **Vite + React + TypeScript** (single-page app, runs locally with `npm run dev`)
- **d3-geo** for projection + path generation
- **topojson-client** + **topojson-simplify** for loading and live simplification (detail slider)
- **us-atlas** (npm) for county geometry — `us-atlas/counties-10m.json` (unprojected lon/lat). Bundled locally, no network calls at runtime.
- Plain CSS (CSS variables) — no UI framework. Keep dependencies minimal.
- No backend. Everything runs in the browser.

## Environment

- Owner is on **Windows**. Use cross-platform npm scripts (no bash-only syntax, no `rm -rf` in scripts). Paths in docs should work in PowerShell.
- Project root: `C:\Users\Ragen\Desktop\Projects\Personal\WA County Map Maker` (spaces in the folder name — quote paths).

## Geometry rules (Washington-specific)

- Washington's state FIPS is `53`. County IDs in `counties-10m.json` are 5-digit FIPS strings (`53001` Adams … `53077` Yakima). Already verified: filtering `objects.counties.geometries` by `id.startsWith('53')` yields **exactly 39 counties**, each with `properties.name`. Re-verify at M2 and assert the count is 39.
- **Build a WA-only topology object** before meshing: a new `GeometryCollection` containing only the 39 WA county geometries, sharing the original topology's arcs. Then:
  - Interior borders (county-to-county): `topojson.mesh(topo, waCounties, (a, b) => a !== b)`
  - Outer border (state outline — coastline, Columbia River, Canada & Idaho lines): `topojson.mesh(topo, waCounties, (a, b) => a === b)`
  - Because neighboring states' counties are excluded, edges shared with Oregon/Idaho counties correctly become outer-border edges.
- Simplify on the **full** topology (`presimplify` once), then rebuild the WA collection/meshes from the simplified result, so county borders stay watertight at every detail level.
- Puget Sound, the San Juan Islands, and Island County are multi-part polygons with water between them — make sure fills and click targets work for every island part, and that tiny islands don't disappear unexpectedly at mid detail (it's fine if they drop out at the lowest settings).
- County identity: key everything by 5-digit FIPS string; keep a lookup table of FIPS → county name (+ a short label for chips) in `src/data/counties.ts`, generated from the atlas data and checked in.

## Projection

- Default: Lambert Conformal Conic tuned for Washington — `d3.geoConicConformal().parallels([45.83, 47.33]).rotate([120.5, 0])` (Washington State Plane-style), then `fitExtent` to the 2160 square minus padding. This keeps the state's top edge (the 49th parallel) looking straight and level, the way people expect Washington to look.
- Option: Mercator (`geoMercator`) as a "web map" look.
- Option: rotation fine-tune slider (±5°) for the central meridian so the user can level the Canada line exactly.

## Architecture rules (same as Map Maker)

- **One source of truth for rendering.** The on-screen preview and the PNG export must come from the *same* render function that produces an SVG from `(geometry, settings, selection)`. Export = rasterize that SVG onto a 2160×2160 canvas. Never maintain two separate drawing paths.
- **Stroke widths are defined in export pixels** (px at 2160×2160). The preview scales the whole SVG down via `viewBox`, so what you see is proportionally what you get.
- **Transparent background** by default: no background rect unless the user turns on a background color. Canvas must not be filled before drawing.
- Strokes default to `stroke-linejoin="round"`, `stroke-linecap="round"`. Fills are drawn per-county with no stroke; borders come from the meshes above so shared edges never double up.
- Slider (0–100) maps to simplification weight on a log scale — low end usefully chunky, high end full detail. Memoize; must stay smooth.
- Settings live in one typed object (`MapSettings`) with defaults in one file. Persist settings + selection to `localStorage` under keys namespaced `wa-county-map:*` (so it never collides with the US Map Maker), wrapped in try/catch. Named presets + JSON import/export.

## Code style

- TypeScript strict mode. Modules: `src/map/` (geometry, projection, render-to-svg), `src/export/`, `src/ui/`, `src/state/`, `src/data/`.
- Functional React components + hooks. `useReducer` + context; no global state library.
- No comments explaining obvious code; do comment the non-obvious geo/export math.

## Verifying work

- After each milestone: `npm run build` must pass with zero TS errors.
- Assert exactly 39 county features render.
- Check exports for real: PNG must be exactly 2160×2160, have an alpha channel, and transparent corners — `scripts/check-png.mjs` (`pngjs` devDependency).
- Test at both extremes of the detail slider and at stroke widths 0, 1, and 20. Zoom the preview on the San Juans/Puget Sound and the Columbia River border to check for gaps or slivers between counties.

## Commands

- `npm install` — install deps
- `npm run dev` — local dev server
- `npm run build` — type-check + production build
- `npm run preview` — serve the build
