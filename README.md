# WA County Map Maker

A local tool for making stylized maps of Washington's 39 counties. Click counties to select them, style the map, and export a transparent PNG at exactly 2160 × 2160 px (or SVG for Figma / Illustrator). It's the county sibling of `..\Map Maker` and works the same way.

Everything runs in your browser. There's no backend and no network calls, and the map data (us-atlas, 1:10m) is bundled.

## Run it (Windows)

You need [Node.js](https://nodejs.org) 20 or newer. Open PowerShell in this folder (the path has spaces, so keep the quotes):

```powershell
cd "C:\Users\Ragen\Desktop\Projects\Personal\WA County Map"
npm install        # first time only
npm run dev
```

Then open the URL it prints (usually http://localhost:5173). Press `Ctrl+C` in PowerShell to stop it.

## Using it

- **Select counties:** click a county, or hold the mouse and drag across several. Island parts (San Juans, Whidbey, Camano, Vashon) are clickable, including a little water around them. You can also type in **Find county…** and press `Enter` to toggle the highlighted match, which helps with small ones like San Juan or Wahkiakum. Click a chip to deselect that county.
- **Detail:** lower the slider for chunkier, more geometric shapes. At 100 you get the full 1:10m outline. Small islands stay down to about 20 and drop out below that.
- **Strokes:** widths are in **export pixels** (px at 2160). The preview is a scaled-down copy of the export, so a 4 px line in the panel is 4 px in the PNG. County lines and the state outline (coast, Columbia River, Canada and Idaho lines) are styled separately.
- **Layout:** **WA Lambert** (State Plane-style conic, the default) or **Mercator**. **Rotation** (±5°, Lambert only) nudges the central meridian to level the Canada line. You can also set padding or add an optional background color. With no background color, the export is transparent.
- **Presets:** your settings and selection autosave. Save named presets, and use **JSON** / **Import JSON** to back them up or share them (`*.wamap.json`).
- **Export:** `Ctrl+E` or **Export PNG**. Files are named `wa-counties_<n>-selected_<YYYYMMDD-HHmm>.png`. After each export, the panel shows the measured size, RGBA, and whether the corners are transparent. **Export SVG** saves the same drawing as vectors, with named layers (`counties/county-king`, `interior-borders`, `outer-border`, …).

`Esc` clears the hover highlight.

With interior borders set below 1 px, the SVG gains a `seam-seal` layer: a 1 px line *under* the fills that hides the faint anti-aliasing hairline where two counties meet. It is completely covered by the fills, and you can delete it in Figma if you don't want it.

## Verifying an export

```powershell
npm run check-png                                      # newest wa-counties_*.png in .\exports or Downloads
npm run check-png -- "$env:USERPROFILE\Downloads\wa-counties_3-selected_20261201-1200.png"
```

This checks that the file is 2160×2160, RGBA (has an alpha channel), and has fully transparent corners. Add `--size 4320` for a custom export size, or `--allow-background` if you exported with a background color.

## Other commands

- `npm run build`: type-check and build a production bundle into `dist\`
- `npm run preview`: serve that build locally
- `node scripts/gen-counties.mjs`: regenerate `src\data\counties.ts` from the atlas
