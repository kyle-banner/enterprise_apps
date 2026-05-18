# Enterprise Application Landscape Radar — Claude Context

## What this is

An interactive SVG polar-chart that maps enterprise applications by **team** (wedge) and **capability dimension** (ring). No build step — React 18 + Babel run entirely from CDN in the browser. Data lives in `data.json` and must be served over HTTP (not `file://`).

```
npm run serve      # npx serve . on port 3000
python3 -m http.server  # port 8000
```

## File map

```
index.html                  HTML shell, all CSS, CDN script tags
js/constants.js             CX/CY, OUTER_R, INNER_R, LABEL_R, DIM_COLORS, ICON_COLORS
js/geometry.js              polar(), arcPath(), ringRadii(), teamAngles(), arcPositions(), labelRotation()
js/components/MultiSelect.js  Reusable multi-select dropdown (Teams + Dimensions filters)
js/components/AppSpotlight.js Spotlight App single-select filter
js/components/AppIcon.js    SVG icon: Google favicon, fallback to colored initial
js/components/Tooltip.js    Fixed-position hover tooltip
js/components/Drawer.js     Right-side drawer with full app details + placements list
js/components/JsonModal.js  Load JSON modal (paste a new config at runtime)
js/components/RadarChart.js Main SVG chart — cells, icons, spokes, ring borders, labels
js/App.js                   Root component, state, data fetch, layout
data.json                   App data (see schema below)
scripts/merge-forms.js      Node.js quarterly pipeline: MS Forms XLSX → data.json
package.json                deps: xlsx; scripts: merge, serve
```

Scripts load in DOM order in `index.html` — all share global scope (no ES modules). Order matters:
`constants.js → geometry.js → MultiSelect → AppSpotlight → AppIcon → Tooltip → Drawer → JsonModal → RadarChart → App`

## data.json schema

Each app appears **once**; a `placements` array lists every `{team, dimension}` it belongs to.

```json
{
  "config": {
    "title": "Enterprise Application Landscape",
    "subtitle": "Capability Dimension Radar",
    "dimensions": ["Core", "People", "Process", "Data", "Technology"],
    "teams": ["Supply Chain", "Finance", "Human Resources", "Information Technology",
              "Engineering", "Legal & Compliance", "Sales & Marketing", "Operations"]
  },
  "applications": [
    {
      "id": "app-001",
      "name": "Workday",
      "domain": "workday.com",
      "description": "...",
      "tags": ["HCM", "Payroll", "Benefits"],
      "lastSeen": "Q2 2026",
      "placements": [
        { "team": "Human Resources", "dimension": "People" },
        { "team": "Finance", "dimension": "Data" }
      ]
    }
  ]
}
```

## Key geometry

- SVG viewBox: `0 0 900 900`. Center: `CX=450, CY=450`.
- `INNER_R=58` (hub), `OUTER_R=368` (chart edge), `LABEL_R=418` (team label radius).
- `polar(r, deg)` — 0°=top, clockwise. Returns `{x, y}` in SVG coords.
- `ringRadii(n)` — returns n+1 radii evenly spaced from INNER_R to OUTER_R.
- `teamAngles(n)` — divides 360° into n equal wedges: `[{start, end, mid}, ...]`.
  - Selected teams **always expand to fill 360°**. Memoized on `selTeams.length`.
- `arcPositions(count, midR, startAngle, endAngle)` — spaces icons along the arc.
  - `ICON_STEP_PX=30` arc-length per slot, `MARGIN_DEG=3` clearance from spokes.
  - Returns `{positions: [{x,y}], overflow, badgePos}`.

## SVG full-circle fix (single-team view)

When exactly 1 team is selected, `teamAngles(1)` returns `start=0, end=360`.
`arcPath` with start===end produces a degenerate SVG arc (start point === end point — browser silently drops it), making all ring cells invisible.

**Fix (in RadarChart.js):** detect `isFullCircle = (end - start) >= 360` and render a stroked `<circle>` instead of a `<path>`:

```jsx
const isFullCircle = (end - start) >= 360;
const midR         = (iR + oR) / 2;
const ringWidth    = oR - iR;

{isFullCircle
  ? <circle cx={CX} cy={CY} r={midR} fill="none" stroke={fill} strokeWidth={ringWidth} />
  : <path d={arcPath(iR, oR, start, end)} fill={fill} stroke={stroke} strokeWidth={sw} />
}
```

A stroked circle at `r=midR` with `strokeWidth=oR-iR` fills exactly the iR→oR annular band, matching the multi-team wedge appearance.

`arcPath` itself also has a full-circle branch (two 180° semicircles, outer CW + inner CCW via nonzero winding rule), but the `<circle>` approach in RadarChart is the reliable path — both guards exist.

## Cell fill logic

```js
if (hasApps && dimActive) {
  if (spotlightActive) {
    if (hasSpotlit) { fill='rgba(245,158,11,0.18)'; stroke='rgba(245,158,11,0.7)'; sw=1.5; }  // amber
    else            { fill='rgba(99,179,237,0.05)'; stroke='rgba(99,179,237,0.15)'; sw=0.5; }  // faded
  } else {
    fill='rgba(99,179,237,0.22)'; stroke='rgba(99,179,237,0.55)'; sw=1;  // normal blue
  }
} else {
  fill   = dimActive ? dc.ring   : 'rgba(15,23,42,0.3)';    // neutral / dark
  stroke = dimActive ? dc.stroke : 'rgba(51,65,85,0.4)';
  sw = 0.5;
}
```

All dimension rings share the same fill color (`rgba(30,41,59,0.55)`) — only their legend swatch colors differ.

## Spotlight App feature

`AppSpotlight` is a single-select dropdown. Selecting an app:
- Highlights cells containing that app in amber.
- Fades all other cells and icons to near-invisible.
- Clicking the same app again clears the spotlight.
- Shows a "N teams" amber badge next to multi-team apps in the dropdown.

## Quarterly data pipeline

```bash
npm install                   # first time only (installs xlsx)
# Export from Microsoft Forms → Responses → Open in Excel → save .xlsx
npm run merge -- responses-q3-2026.xlsx --quarter "Q3 2026"
```

Form question titles must match `COLUMN_MAP` in `scripts/merge-forms.js`:
`App Name`, `Domain`, `Team`, `Capability Dimension`, `Description`, `Tags`

The script groups rows by app name, upserts placements by team, flags apps/teams not seen this quarter (never auto-deletes), and sets `lastSeen` on every touched app.

## App state (App.js)

| State var     | Type     | Purpose                              |
|---------------|----------|--------------------------------------|
| `data`        | object   | Parsed data.json                     |
| `selTeams`    | string[] | Currently selected teams (all by default) |
| `selDims`     | string[] | Currently selected dimensions (all by default) |
| `search`      | string   | Search query (filters icon opacity)  |
| `spotlightApp`| string?  | Name of spotlit app, or null         |
| `tooltip`     | object   | `{app, pos}` for hover tooltip       |
| `drawer`      | object?  | App clicked → opens right drawer     |
| `showJson`    | bool     | Controls Load JSON modal             |
| `loadErr`     | string   | Error message if data.json fetch fails |

## Drawer

Opens on icon click. Shows:
- Favicon (Google S2 API) with colored-initial fallback.
- All placements with `← here` marker on the clicked placement.
- Section title changes to "Placements (N teams)" when `placements.length > 1`.
- Description and tags.

## Known quirks / things to watch

- **Hard refresh** (`Cmd+Shift+R`) required after editing JS files — Babel standalone caches aggressively.
- `fetch('./data.json')` is blocked in Chrome on `file://`. Always use `npm run serve` or `python3 -m http.server`.
- AppIcon keys must be `${app.id}-${app.team}` (not just `app.id`) because the same app can appear in multiple cells via placements.
- `arcPositions` uses `midR` (arc at center of ring band). Icon opacity transitions via CSS `transition: opacity 0.25s`.
