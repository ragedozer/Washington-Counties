# WA County Map Maker — Build Plan

## Goal

A local browser tool that renders all 39 Washington counties, lets you click counties to toggle them "selected," style everything, and export a **transparent-background PNG at exactly 2160×2160 px**. Feature parity with the US state Map Maker.

## Layout

```
┌──────────────────────────────────────────────┬───────────────────┐
│                                              │  CONTROLS PANEL   │
│                                              │  ─ Selection      │
│          Square map canvas (1:1)             │  ─ Detail         │
│     checkerboard behind = transparency       │  ─ Fills          │
│     hover highlight + county name tooltip    │  ─ Strokes        │
│                                              │  ─ Layout         │
│                                              │  ─ Presets        │
│                                              │  ─ Export         │
└──────────────────────────────────────────────┴───────────────────┘
```

The preview is always square so it matches the 2160×2160 output. Washington is wider than it is tall, so by default it fits by width and centers vertically. A checkerboard sits behind the map (UI only, never exported).

## Features

### Selection
- Click a county to toggle selected / unselected.
- Hover: subtle highlight + tooltip with county name.
- Buttons: Select all · Clear · Invert.
- Selected-county list as clickable chips (county names) so you can deselect from the list too.
- Searchable county list (type "King", "Spok…") to toggle counties without hunting on the map — handy for small ones like San Juan, Island, Wahkiakum.
- Optional: drag-to-paint (hold mouse and sweep across counties).

### Detail / complexity
- Slider 0–100 driving live topology simplification (topojson-simplify, log-scaled weight).
- Low = blocky/geometric stylization, high = full 1:10m detail.

### Fills
- Unselected fill color + opacity.
- Selected fill color + opacity.
- Toggle: hide unselected counties entirely (export only the selected shapes).

### Strokes
- **Interior borders** (county-to-county lines): color, width (0–40 export px), opacity.
- **Outer border** (state outline / coastline): color, width, opacity — separate so you can do a heavy state outline with hairline county lines.
- Toggle: selected counties get their own outline color/width (drawn on top).
- Line join: round / miter / bevel.

### Layout
- Projection: Washington Lambert Conformal Conic (default) · Mercator.
- Rotation fine-tune (±5°) to level the northern border.
- Padding (% of canvas) — map auto-fits inside 2160×2160 minus padding via `projection.fitExtent`.
- Optional background color toggle (off = transparent).

### Presets
- Settings + selection autosave to localStorage (`wa-county-map:*` keys).
- Save / load / delete named presets.
- Export / import preset as JSON.

### Export
- **PNG 2160×2160, transparent** — same SVG as preview, rasterized onto an offscreen 2160×2160 canvas with no background fill, `canvas.toBlob('image/png')`, download.
- Filename: `wa-counties_<n>-selected_<YYYYMMDD-HHmm>.png`.
- **SVG export** (same render, vector) for Figma/Illustrator. Give each county path an `id` like `county-king` so layers are named nicely on import.
- Optional: custom export size field (default and primary = 2160).

## Technical approach

| Concern | Approach |
|---|---|
| Geometry | `us-atlas/counties-10m.json`, filter to FIPS `53xxx` (39 counties), bundled |
| Projection | `geoConicConformal().parallels([45.83,47.33]).rotate([120.5,0]).fitExtent(...)` in 2160 space |
| Simplify | `presimplify` once on full topo → `simplify(topo, weight)` on slider change → rebuild WA collection, memoized |
| Rendering | Pure `renderMapSvg(geo, settings, selection) → SVG`, viewBox `0 0 2160 2160` |
| Borders | Fills per county (no stroke) → interior mesh `a !== b` → outer mesh `a === b` (on WA-only collection) → selected outlines on top |
| Interaction | Preview uses same paths as React elements with handlers keyed by FIPS |
| Export | SVG → Blob URL → `Image` → canvas (2160², transparent) → PNG → download |
| Persistence | localStorage (try/catch), preset JSON import/export |

## Milestones

- [x] **M1 — Scaffold.** Vite + React + TS, deps installed, folder structure, two-column app shell. If `..\Map Maker` exists, port its UI shell, controls, and styles.
- [x] **M2 — Map renders.** Load counties, filter to WA, build WA-only collection, projection fit to 2160 square, render fills + interior mesh + outer mesh. Assert exactly 39 counties.
- [x] **M3 — Selection.** Click toggling (including island parts), hover tooltip, select all / clear / invert, chips, searchable list.
- [x] **M4 — Style controls.** Detail slider, fills, interior + outer strokes, selected outline, line join, hide-unselected, padding, projection + rotation, background toggle.
- [x] **M5 — Export.** PNG 2160×2160 transparent + SVG with named county layers. Verify with `scripts/check-png.mjs`.
- [x] **M6 — Presets & persistence.** Autosave, named presets, JSON import/export.
- [x] **M7 — Polish.** Match Map Maker's look (dark neutral panel, compact controls, color pickers with hex fields), shortcuts (`Ctrl+E` export, `Esc` clear hover), README with Windows run instructions.

## Out of scope (for now)

County labels/text on the map, other states, cities/roads/water features, animation, multiple color groups beyond selected/unselected (keep `selection` shaped as `Record<fips, groupId>`-friendly for a v2).
