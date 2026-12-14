**Kickoff prompt — WA County Map Maker**

> Read CLAUDE.md and PLAN.md in this folder first — they define the stack, architecture rules, and milestones for a local Washington State county map tool. Follow them exactly.
>
> This is a sibling of my existing US state map tool in `..\Map Maker`. Before writing anything, look through that project's `src` folder. Reuse its controls panel, color pickers, export pipeline, presets, and styling wherever they fit — copy the code into this project and adapt it from states to counties. The finished tool should look and feel the same as Map Maker.
>
> Build milestone by milestone, M1 through M7. After each one, run `npm run build` to confirm zero TypeScript errors, tick the checkbox in PLAN.md, and give me a one-line status before moving on. Don't stop between milestones unless something is blocked or a decision isn't covered by the docs — if so, ask me.
>
> The non-negotiables: preview and export come from the same SVG render function; stroke widths are defined in 2160px export space; and the PNG export is exactly 2160×2160 with a transparent background. In M5, actually verify the PNG's dimensions and alpha channel with the check script.
>
> In M2, confirm the WA filter gives exactly 39 counties, and build the meshes from a WA-only geometry collection so the state outline and county lines can be styled separately. Check the San Juan Islands, Puget Sound, and the Columbia River border closely for gaps or slivers at several detail levels.
>
> When everything's done, write a short README with how to run it on Windows, and tell me the command to start it.
