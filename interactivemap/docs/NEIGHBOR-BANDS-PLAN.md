# Neighbor Bands — Design & Implementation Plan

Adds compass-direction navigation tabs to the edges of every interactive map,
giving players a way to discover and navigate to adjacent maps and off-map
locations without leaving the map page.

---

## Goal

Several locations exist in the world but fall outside a given map's image
boundary — either because they are on a map not yet converted to interactive,
or because they are simply off the edge of the current image.  Right now those
locations have no on-map affordance.

The solution: **thin neighbor bands** that appear just outside the four edges of
the map image, inside the scrollable viewport.  Each band contains one or more
**gold flanged tabs** — one per destination in that compass direction.  The tabs
scroll and zoom with the map so they appear naturally at the boundary when you
pan to an edge.

---

## Visual design

### Layout — `.map-frame` grid

A new outer container `.map-frame` wraps the existing `.map-wrap` (image + SVG
overlay) and the eight possible neighbor bands.  It is a 3×3 CSS grid:

```
┌───────────┬────────────────────────────┬───────────┐
│  NW cell  │       North band           │  NE cell  │
├───────────┼────────────────────────────┼───────────┤
│           │                            │           │
│ West band │   .map-wrap (img + svg)    │ East band │
│           │                            │           │
├───────────┼────────────────────────────┼───────────┤
│  SW cell  │       South band           │  SE cell  │
└───────────┴────────────────────────────┴───────────┘
```

`.map-frame` replaces `.map-wrap` as the element whose margins are adjusted for
centering when the map fits inside the viewport (see JS changes below).
`.map-wrap` continues to be sized to exactly `imgW × imgH` at current scale —
no change to the image/SVG coordinate system.

The center column/row sizes are `imgW × imgH` at current scale (driven by
`.map-wrap`'s explicit `width`/`height`).  The band rows/columns are fixed
height/width (e.g. `48px` N/S, `52px` E/W) and do not stretch.

Bands that have no entries are simply absent from the DOM (not injected by
`map-shell.js`) — the grid cell collapses to zero automatically.

### The flange tab

Each destination is a single `<a>` element styled as a **gold parchment tab**
with a pointed-tip clip-path, mirroring the crimson map-picker drop-tab in the
header ribbon.

```
   ┌──────────────────────┐
  ◄│  ↑  Brackenford      │
   └──────────────────────┘
```

- **Background:** `var(--parchment)` / cream
- **Border:** `1px solid var(--gold)`, `clip-path` to taper the leading tip
  toward the map edge (pointing inward — the tab "comes from" outside)
- **Arrow icon:** a single rightward SVG arrow rotated per direction via CSS
  `transform: rotate(Ndeg)`.  The same icon handles all 8 directions.
- **Label:** `var(--ink)` text, `'IM Fell English SC'` to match the rest of the
  page chrome.  Single-line, truncated with ellipsis if the band is narrow.

Hover state: gold border thickens / background warms (same palette as
`.loclist-item:hover`).  Click: navigates to `href` immediately (desktop) or
triggers the mobile popover flow (see below).

### Horizontal bands (N / S)

Tabs lay out left-to-right inside the band.  The band is a flex row, centered.
If multiple tabs exist they are spaced evenly.  The N band's tabs point upward
(tab tip faces up, arrow points up); the S band's tabs point downward.

### Vertical bands (W / E)

Tabs stack top-to-bottom in a flex column.  To keep text readable without
resorting to rotated glyphs, the label text uses CSS `writing-mode: vertical-rl`
rotated 180° on the W side so it reads top-to-bottom, and normal
`vertical-rl` on the E side.  The arrow icon stays upright (not rotated with
the text) and is positioned at the outer tip of the tab.

### Corner cells (NW / NE / SW / SE)

Each corner cell can contain at most one tab (driven by `edge: 'corner'` in the
`neighbors` data, or automatically when both H and V neighbors are present for
that diagonal).  On mobile the corner cell collapses to just an arrow button.
The JSON `edge` field on a corner-direction entry (`ne`, `nw`, `se`, `sw`)
controls which band hosts it:

| `edge` value | Renders in… |
|---|---|
| `'h'` (default) | Horizontal band (N or S row) |
| `'v'` | Vertical band (W or E column) |
| `'corner'` | Its own corner cell |

---

## Arrow icon

The stripped SVG is baked into `map-interactive.js` as an inline string constant
`SVG_NEIGHBOR_ARROW`.  CSS `transform: rotate(Ndeg)` on the `.neighbor-tab-arrow`
wrapper points it in the correct direction per band.

**Convention: north = 0°**, clockwise bearing.  The icon naturally points west,
so an offset of `+90°` is added to convert bearing → icon rotation:

```js
// Clockwise bearing from north (compass convention)
const DIR_BEARING = { n:0, ne:45, e:90, se:135, s:180, sw:225, w:270, nw:315 };
// Icon points west natively → add 90° to align 0° with north
const rot = DIR_BEARING[dir] + 90;
```

Resulting rotations for reference:

| Direction | Bearing | Icon rotation |
|---|---|---|
| N  |   0° |  90° |
| NE |  45° | 135° |
| E  |  90° | 180° |
| SE | 135° | 225° |
| S  | 180° | 270° |
| SW | 225° | 315° |
| W  | 270° | 360° (= 0°) |
| NW | 315° |  45° |

The arrow is a clean geometric chevron-tipped arrow — no attribution required,
drawn from scratch as inline SVG, consistent with the existing chevron SVGs
already in `map-shell.js` but unique.

Use `stoneford/interactivemap/icons/arrow-head.svg` (may need to be stripped of metadata).  This is pointing west (left).

---

## Interaction model

### Desktop (≥ 900 px)

**Single entry in a band:**
- Full tab with arrow + label is always visible in the band.
- **Hover:** shows the existing `showTooltip()` with the destination name
  (redundant but consistent with how hotspot tooltips work).
- **Click:** navigates directly to `href`.

**Multiple entries in a band:**
- All tabs are shown side-by-side (H bands) or stacked (V bands) if space
  allows.  No collapse — the band height/width is fixed and all tabs fit because
  labels are truncated.
- Each tab behaves as a single entry above.

### Mobile (< 900 px)

**Single entry in a band:**
- The tab shrinks to **arrow icon only** (label hidden via CSS).
- **First tap:** opens a small popover anchored to the tab (same mechanism as
  `.pc-ref` / `.npc-ref` popovers — `showNeighborPopover()`).  Popover shows:
  - Direction label ("To the North")
  - Destination name in heading style
  - "Go →" link to `href`
- **Second tap on the same tab:** navigates (the popover's "Go →" link fires).
- **Tap outside:** dismisses the popover (same `touchend` document listener
  pattern used for PC popovers).

**Multiple entries in a band:**
- The band shows a single **arrow-only button** (no tabs).
- **Tap:** opens a small **dropdown panel** (same appearance as the map-picker
  panel — dark brown background, gold border, stacked `<a>` entries).
  Each entry in the dropdown shows the destination name.  Tapping an entry
  navigates directly.
- The dropdown is dismissed by tapping outside or pressing Escape.

---

## Data model

### `MAP_CONFIG.neighbors` array

Each `map-*.html` stub gains an optional `neighbors` array in its `MAP_CONFIG`:

```js
window.MAP_CONFIG = {
  name:    'Stoneford',
  imgSrc:  '../maps/stoneford.jpg',
  imgW:    1055,
  imgH:    1491,
  dataUrl: 'data/stoneford-locations.json',

  neighbors: [
    // ── Navigation entries — link to another map or page ──────────────────
    //
    //   dir:   required. One of: 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw'
    //   label: required. Display name for the destination.
    //   href:  required (navigation entries). URL to navigate to on click.
    //          Use 'map-<name>.html'       for interactive maps in this folder.
    //          Use '../maps.html#<anchor>' for static-only maps.
    //          Use '../locations.html#<id>' to deep-link a specific location.
    //   edge:  optional. For diagonal directions only ('ne','nw','se','sw').
    //          'h' (default) → place in the horizontal N or S band.
    //          'v'           → place in the vertical E or W band.
    //          'corner'      → place in the corner cell.

    { dir: 'n',  label: 'The Northern Marches', href: '../maps.html#northern-marches' },
    { dir: 'e',  label: 'Brackenford',           href: 'map-brackenford.html' },
    { dir: 's',  label: 'Morrowick',             href: 'map-morrowick.html' },
    { dir: 'w',  label: 'Willip',                href: 'map-willip.html' },

    // Diagonal example — appears in the South band (edge: 'h' is default for se/sw):
    { dir: 'se', label: 'Gristmere',             href: 'map-gristmere.html' },

    // Diagonal example — pinned to its own corner cell:
    { dir: 'nw', label: 'Eastern Furyondy',      href: '../maps.html#eastern-furyondy', edge: 'corner' },

    // ── Open-location entries — open a hotspot drawer on THIS map ─────────
    //
    //   action:     required. Must be 'open-location'.
    //   locationId: required. The `id` field of the target location in the
    //               map's JSON data file (e.g. stoneford-locations.json).
    //   href:       NOT used. Omit entirely.
    //
    //   map-shell.js renders a <button> (not <a>) with:
    //     data-action="open-location"  data-location-id="<id>"
    //   map-interactive.js handles the click: scrollToHotspot(loc) + openDrawer(loc, null).
    //   On mobile, the popover shows "Open →" and executes the action on second tap.
    //
    // Example:
    { dir: 'ne', label: 'The Weeping Stones', action: 'open-location', locationId: 12 },
  ]
};
```

If `neighbors` is absent or empty, no bands are injected and the page renders
exactly as before.

### Off-map locations in the locations JSON

Locations that exist in the world but have no `coords` on this map continue to
appear in the **☰ Locations list** as before (see DATA-FORMAT.md — coord-less
entries).  The `neighbors` mechanism is specifically for navigating to *other
maps or areas*, not for unlocking the drawer for a specific location on this
map.

If a destination is both a named location *and* a whole other map, link to the
map page (`href: 'map-brackenford.html'`) — not to a specific location anchor.

---

## Files changed

| File | Change |
|------|--------|
| `map-shell.js` | Inject `.map-frame` wrapper; inject neighbor band `<div>` elements from `MAP_CONFIG.neighbors`; arrow SVG constant |
| `map-interactive.css` | `.map-frame` grid; band styles; tab styles; corner-cell styles; mobile arrow-only collapse; mobile dropdown panel; neighbor popover |
| `map-interactive.js` | Introduce `frame` variable (`.map-frame`); redirect all `wrap.style.margin*` → `frame.style.margin*`; neighbor popover logic; mobile multi-entry dropdown logic |
| `map-stoneford.html` | Add `neighbors` to `MAP_CONFIG` |
| `map-brackenford.html` | Add `neighbors` to `MAP_CONFIG` |
| `map-morrowick.html` | Add `neighbors` to `MAP_CONFIG` |
| `map-gristmere.html` | Add `neighbors` to `MAP_CONFIG` |
| `map-willip.html` | Add `neighbors` to `MAP_CONFIG` |
| `DATA-FORMAT.md` | Note re: coord-less off-map locations (already documented; minor cross-ref addition) |
| `NEW-MAP-GUIDE.md` | Add Step for populating `MAP_CONFIG.neighbors` |

---

## JS architecture detail — `wrap` vs `frame`

Currently `.map-wrap` serves dual roles:
1. **Image sizing container** — `wrap.style.width/height` = `imgW × imgH × scale`
2. **Centering unit** — `wrap.style.marginLeft/Top` used by `syncWrapSize` and
   `panMapTo` to center the map when it fits inside the viewport

After this change `.map-frame` takes over role 2.  `.map-wrap` retains role 1.

Changes in `map-interactive.js`:

```js
// New variable — added alongside existing wrap declaration
const frame = viewport.querySelector('.map-frame');

// syncWrapSize: width/height stay on wrap; margins move to frame
function syncWrapSize() {
  const scaledW = Math.round(imgW * scale);
  const scaledH = Math.round(imgH * scale);
  wrap.style.width  = scaledW + 'px';   // unchanged
  wrap.style.height = scaledH + 'px';   // unchanged
  const vw = viewport.clientWidth;
  const vh = viewport.clientHeight;
  // Frame centering (was: wrap.style.margin*)
  frame.style.marginLeft   = scaledW < vw ? Math.floor((vw - scaledW) / 2) + 'px' : '0';
  frame.style.marginTop    = scaledH < vh ? Math.floor((vh - scaledH) / 2) + 'px' : '0';
  frame.style.marginRight  = '0';
  frame.style.marginBottom = '0';
  frame.style.transform    = '';   // clear legacy
}
```

All other `wrap.style.margin*` occurrences in `panMapTo`, `applyScale`,
`touchmove`, and pointer-drag are similarly redirected to `frame.style.margin*`.
The `parseInt(wrap.style.marginLeft)` reads that capture the current margin for
pan calculations also change to `frame.style.marginLeft`.

**Total occurrences to redirect:** 23 `wrap.style.margin*` references across
`syncWrapSize`, `panMapTo`, `applyScale`, the touch block, and the pointer-drag
block.  `wrap.style.width/height` (2 occurrences) and `wrap.style.transform` (1
in `syncWrapSize`) remain on `wrap`.

---

## CSS detail — `.map-frame`

```css
/* Outer scroll-content container.  Sizes to map image + bands. */
.map-frame {
  display: inline-grid;
  /* Column widths: W-band | map image | E-band.
     The image column is set by .map-wrap's explicit width — grid auto-tracks it.
     Band columns are fixed (or absent when empty).                             */
  grid-template-columns: auto 1fr auto;
  grid-template-rows:    auto 1fr auto;
  /* position:relative lets absolutely-positioned children (tooltip etc.)
     remain anchored to the frame if needed. */
  position: relative;
}

/* Band containers */
.map-band-n  { grid-column: 2; grid-row: 1; display: flex; flex-direction: row;    align-items: flex-end;   justify-content: center; padding-bottom: 4px; min-height: 48px; }
.map-band-s  { grid-column: 2; grid-row: 3; display: flex; flex-direction: row;    align-items: flex-start; justify-content: center; padding-top:    4px; min-height: 48px; }
.map-band-w  { grid-column: 1; grid-row: 2; display: flex; flex-direction: column; align-items: flex-end;   justify-content: center; padding-right:  4px; min-width:  52px; }
.map-band-e  { grid-column: 3; grid-row: 2; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; padding-left:   4px; min-width:  52px; }
/* Corner cells */
.map-band-nw { grid-column: 1; grid-row: 1; display: flex; align-items: flex-end;   justify-content: flex-end; }
.map-band-ne { grid-column: 3; grid-row: 1; display: flex; align-items: flex-end;   justify-content: flex-start; }
.map-band-sw { grid-column: 1; grid-row: 3; display: flex; align-items: flex-start; justify-content: flex-end; }
.map-band-se { grid-column: 3; grid-row: 3; display: flex; align-items: flex-start; justify-content: flex-start; }

/* .map-wrap stays in center cell */
.map-wrap    { grid-column: 2; grid-row: 2; }
```

Band rows/columns that have no content (no `.map-band-*` child injected) remain
in the grid as zero-size tracks — no visual effect.

---

## CSS detail — neighbor tabs

```css
/* Base tab — shared by all directions */
.neighbor-tab {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px 5px 10px;
  background: var(--parchment);
  color: var(--ink);
  font-family: 'IM Fell English SC', Georgia, serif;
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  text-decoration: none;
  border: 1px solid var(--gold);
  cursor: pointer;
  /* Clip-path applied per-direction to taper the edge facing the map */
}
.neighbor-tab:hover,
.neighbor-tab:focus { background: #fff8e4; border-color: var(--gold-title); outline: none; }

/* Arrow icon wrapper — rotated per direction */
.neighbor-tab-arrow { flex: none; display: inline-flex; }

/* Label — hidden on mobile */
.neighbor-tab-label { overflow: hidden; text-overflow: ellipsis; max-width: 140px; }

/* Clip-path tips — tab edge faces the map, bevelled inward */
.map-band-n .neighbor-tab { clip-path: polygon(0 0, 100% 0, 100% 70%, calc(100% - 6px) 100%, 6px 100%, 0 70%); }
.map-band-s .neighbor-tab { clip-path: polygon(6px 0, calc(100% - 6px) 0, 100% 30%, 100% 100%, 0 100%, 0 30%); }
.map-band-w .neighbor-tab { clip-path: polygon(0 0, 70% 0, 100% 6px, 100% calc(100% - 6px), 70% 100%, 0 100%); }
.map-band-e .neighbor-tab { clip-path: polygon(30% 0, 100% 0, 100% 100%, 30% 100%, 0 calc(100% - 6px), 0 6px); }

/* Vertical band text orientation */
.map-band-w .neighbor-tab { writing-mode: vertical-rl; transform: rotate(180deg); }
.map-band-e .neighbor-tab { writing-mode: vertical-rl; }
/* …but keep arrow upright */
.map-band-w .neighbor-tab-arrow,
.map-band-e .neighbor-tab-arrow { writing-mode: horizontal-tb; transform: none; }

/* Mobile: hide labels, shrink tab to arrow-button */
@media (max-width: 899px) {
  .neighbor-tab-label { display: none; }
  .neighbor-tab { padding: 6px 8px; }
}
```

---

## CSS detail — neighbor popover (mobile single-entry)

Reuses the `#pc-popover` structure and CSS variables.  A new `#neighbor-popover`
element is created lazily (same pattern as `ensurePopover()`).  It shows:

```
┌──────────────────────────┐
│  ↑  To the North          │
│  The Northern Marches     │
│  Go →                     │
└──────────────────────────┘
```

Styled identically to `#pc-popover` (brown background, gold border, cream text,
same `positionPopover`-style placement).

---

## CSS detail — mobile multi-entry dropdown

Same appearance as `#map-picker-panel` (fixed position, brown background, gold
border, stacked `<a>` entries).  A new `#neighbor-dropdown` element is created
lazily on first use.  It is dismissed by tapping outside or pressing Escape.

---

## Neighbor popover + dropdown — JS sketch

```js
// In map-interactive.js, alongside the pc-popover logic:

let neighborPopover = null;
let neighborDropdown = null;
let neighborPopoverTarget = null;

function ensureNeighborPopover() { /* lazily create #neighbor-popover */ }
function ensureNeighborDropdown() { /* lazily create #neighbor-dropdown */ }

function showNeighborPopover(tab) {
  const p = ensureNeighborPopover();
  neighborPopoverTarget = tab;
  p.querySelector('.neighbor-popover-dir').textContent   = tab.dataset.dirLabel;
  p.querySelector('.neighbor-popover-name').textContent  = tab.dataset.label;
  p.querySelector('.neighbor-popover-link').href         = tab.dataset.href;
  p.classList.add('visible');
  positionPopover(tab);   // reuse existing helper
}

function hideNeighborPopover() {
  if (!neighborPopover) return;
  neighborPopover.classList.remove('visible');
  neighborPopoverTarget = null;
}

function showNeighborDropdown(btn, entries) {
  const d = ensureNeighborDropdown();
  d.innerHTML = '';
  entries.forEach(e => {
    const a = document.createElement('a');
    a.href = e.href;
    a.className = 'neighbor-dropdown-entry';
    a.textContent = e.label;
    d.appendChild(a);
  });
  d.classList.add('open');
  // position anchored to btn
  const r = btn.getBoundingClientRect();
  d.style.top  = r.bottom + 'px';
  d.style.left = Math.max(4, r.left) + 'px';
}

// Touch delegation — attached to .map-frame (injected bands live there)
// Band-level delegated touchend:
//   if target is .neighbor-tab and isMobile():
//     if tab has single entry: popover flow
//     if arrow button (data-multi): dropdown flow
```

---

## `map-shell.js` injection sketch

```js
// After building the map-wrap HTML, wrap it in .map-frame and inject bands:

function buildBands(neighbors) {
  // Group entries by direction
  const byDir = {};
  (neighbors || []).forEach(n => {
    (byDir[n.dir] = byDir[n.dir] || []).push(n);
  });

  // Determine which band each entry belongs to
  // Corner entries: edge:'h' → N or S band; edge:'v' → W or E; edge:'corner' → corner cell
  // ... (full logic per dir)

  // Build HTML for each occupied band
  let html = '';
  for (const [bandClass, entries] of Object.entries(bands)) {
    html += `<div class="${bandClass}">`;
    entries.forEach(e => {
      const rot = (DIR_BEARING[e.dir] || 0) + 90;  // north=0° convention; icon points west
      html += `<a class="neighbor-tab" href="${e.href}"
                  data-dir="${e.dir}" data-label="${esc(e.label)}"
                  data-href="${e.href}" data-dir-label="${DIR_LABELS[e.dir]}">` +
              `<span class="neighbor-tab-arrow" style="transform:rotate(${rot}deg)">${SVG_NEIGHBOR_ARROW}</span>` +
              `<span class="neighbor-tab-label">${esc(e.label)}</span>` +
              `</a>`;
    });
    html += '</div>';
  }
  return html;
}

// In the main innerHTML assembly:
// Replace:  '<div class="map-wrap">…</div>'
// With:     '<div class="map-frame">' + buildBands(neighbors) + '<div class="map-wrap">…</div></div>'
```

---

## `NEW-MAP-GUIDE.md` addition

A new **Step 1b — Add neighbor bands** will be inserted after the existing
Step 1 (Create the HTML page):

> After setting the five core `MAP_CONFIG` fields, add a `neighbors` array to
> declare the adjacent maps and areas reachable from each compass direction.
> See the `neighbors` schema in this plan for the full field reference.
> If a map has no neighbors yet, omit the array entirely — no bands are rendered.

---

## `DATA-FORMAT.md` addition

A new entry will be added to the **New optional fields** compatibility table:

| Field | Location | Notes |
|-------|----------|-------|
| `MAP_CONFIG.neighbors` | `map-*.html` `<script>` block | Array of neighbor band entries; see NEIGHBOR-BANDS-PLAN.md |

And a cross-reference under **Adding a new map** pointing to this plan.

---

## Implementation order

1. **Arrow SVG** — finalise the inline SVG constant for `SVG_NEIGHBOR_ARROW`
2. **`map-shell.js`** — add `.map-frame` wrapper + band injection from `neighbors`
3. **`map-interactive.css`** — add all new CSS (`.map-frame`, bands, tabs,
   popover, dropdown, mobile collapse)
4. **`map-interactive.js`** — add `frame` variable; redirect 23 `wrap.style.margin*`
   occurrences; add popover + dropdown logic
5. **Map HTML files** — add `neighbors` arrays to all five live maps
6. **Docs** — update `DATA-FORMAT.md` and `NEW-MAP-GUIDE.md`
7. **QA** — verify fit-to-screen, zoom in/out, pan to edges, mobile popover,
   mobile multi-entry dropdown, back-button navigation, no regression on existing
   hotspots or drawer behaviour

---

## Open questions / decisions needed before implementation

| # | Question | Default assumption |
|---|----------|--------------------|
| 1 | Should the band background be `var(--parchment)` (same as the map area) or a slightly darker tone to distinguish it? | `var(--parchment)` — seamless continuation of the map area |
| 2 | Band dimensions: N/S height = 48 px, W/E width = 52 px.  Adjust? | These values; revisable via CSS variables |
| 3 | On desktop with multiple entries in a band, should all tabs always be visible, or only the first with a "more" indicator? | All visible, truncated by label max-width |
| 4 | Should the neighbor tab click on mobile *always* go through the popover, or should it navigate directly when the href is a full map page (not an off-site link)? | Always popover on first tap for consistency with the NPC link pattern |
| 5 | Stoneford's actual compass neighbors — which four (or eight) directions and which destinations? | Needs author input before map HTML files are updated |
