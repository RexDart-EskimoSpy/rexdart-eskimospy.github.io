# Adding a New Interactive Map

This guide covers everything needed to add a new interactive map to the site.
The engine (`map-interactive.js` / `map-interactive.css`) is fully generic —
no code changes are needed for new maps. The work is:

1. Create the HTML page
2. Create the locations JSON
3. Measure coordinates
4. Update `maps.html`
5. Add NPC ids to `npcs.html` if needed

---

## Step 1 — Create the HTML page

### Recommended: shell-based stub (preferred)

Copy any existing `map-*.html` to `map-<name>.html`. All the page chrome
(header, nav, map viewport, drawer, locations list, footer) is built
automatically by `map-shell.js`. The only thing to change is the `MAP_CONFIG`
block at the top of `<body>`:

```html
<script>
  window.MAP_CONFIG = {
    name:    'Brackenford',                        // display name — used in title, header, aria-labels
    imgSrc:  '../maps/brackenford.jpg',            // path to map image
    imgW:    1254,                                 // natural image width  (px)
    imgH:    1254,                                 // natural image height (px)
    dataUrl: 'data/brackenford-locations.json'
  };
</script>
<script src="map-shell.js"></script>
<script src="map-interactive.js" defer></script>
<script src="md-links.js" defer></script>
```

That's it. The full stub looks like this:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>Brackenford – Interactive Map - The Wardens of Stoneford</title>
<link rel="stylesheet" href="../style.css">
<link rel="stylesheet" href="map-interactive.css">
<link rel="stylesheet" href="map-page.css">
</head>
<body>
<script>
  window.MAP_CONFIG = {
    name:    'Brackenford',
    imgSrc:  '../maps/brackenford.jpg',
    imgW:    1254,
    imgH:    1254,
    dataUrl: 'data/brackenford-locations.json'
  };
</script>
<script src="map-shell.js"></script>
<script src="map-interactive.js" defer></script>
<script src="md-links.js" defer></script>
</body>
</html>
```

### Alternative: fully static HTML

If `map-shell.js` is not available (e.g. a standalone export with no JS
dependency on the shell), copy an older static map page and change
**five things** manually:

```html
<!-- 1. <title> -->
<title>Brackenford – Interactive Map - The Wardens of Stoneford</title>

<!-- 2. breadcrumb subtitle -->
<p><a href="../maps.html">Map Room</a> — <a href="./map-brackenford.html">Brackenford</a></p>

<!-- 3. map image -->
<img id="map-img" src="../maps/brackenford.jpg" alt="Map of Brackenford"
     width="1254" height="1254" loading="eager">

<!-- 4. SVG viewBox (must match image natural dimensions exactly) -->
<svg id="map-svg" class="map-svg" viewBox="0 0 1254 1254" ...>

<!-- 5. MAP_CONFIG (imgW/imgH only — no name/imgSrc needed in static pages) -->
window.MAP_CONFIG = {
  dataUrl: 'data/brackenford-locations.json',
  imgW:    1254,
  imgH:    1254
};
```

---

Image dimensions are in `maps.html` (the `width`/`height` attributes on the
`<img>` tag for that map). They must be the **natural pixel dimensions** of
the image file, not display dimensions.

---

## Step 2 — Create the locations JSON

Create `data/<name>-locations.json` as a JSON array.

**Minimal entry (placeholder, not yet rendered):**
```json
{ "id": 1, "name": "The Crooked Oar Inn", "type": "tavern", "coords": [0, 0, 0, 0],
  "gm": { "hidden": true } }
```

**Minimal entry (visible, no content yet — grey dot on map and list):**
```json
{ "id": 1, "name": "The Crooked Oar Inn", "type": "tavern", "coords": [400, 300, 560, 330] }
```

**Coord-less entry (appears in list only, no hotspot):**
```json
{ "id": 10, "name": "The Flannish Mound", "type": "ruin",
  "desc": "...", "known": ["..."] }
```

See `DATA-FORMAT.md` for the full schema including `image`, `rumors`,
`history`, `sections`, `connections`, `npcs`, and `gm` fields.

### Content sources to mine

For any new Stoneford-region map, check these files in order:

| Source | What it has |
|--------|-------------|
| `stoneford/locations.html` | Canonical location names, descriptions, chronicle links |
| `stoneford/npcs.html` | NPC bios, last-known status, portrait filenames |
| `stoneford/locations/` | Location images (`cuthbert.jpg`, `tower.jpg`, etc.) |
| `stoneford/chronicle-*.html` | In-world narrative — events at each location |
| `datasets/Stonford Locations Key.pdf` | Numbered location list (older map; names may differ) |
| `datasets/Stoneford NPCs.pdf` | Brief NPC descriptions (may have misspellings) |
| `datasets/Stoneford Blues Overview.pdf` | Setting lore, notable location descriptions |

**Always prefer `locations.html` and `npcs.html` over the PDFs in `datasets/`** — the PDFs
are earlier drafts and may have outdated or misspelled names.

### Party member markup

Use `[[Key]]` tokens in `desc`, `known`, `rumors`, `history`, and NPC `note`
fields to link party member names to their portrait popovers.

Valid keys: `Dell`, `Frances`, `Vesper`, `Jacques`, `Aether`, `Theron`,
`Topher`, `Jasper`.

For possessives or custom display: `[[Jacques|Jacques's]]`.

### PC portraits in NPC entries

To show a party member's portrait in the drawer, add them as an NPC entry
with an explicit `portrait` path:

```json
{
  "name": "Vesper Stormshadow",
  "role": "The Wardens",
  "portrait": "../images/Vesper%20Stormshadow.jpg",
  "note": "Elf Rogue. ..."
}
```

The engine auto-resolves the link to `party.html#vesper` via the PARTY roster —
no `href` field needed for party members or named Stoneford NPCs.

---

## Step 3 — Measure coordinates

Coordinates are `[x1, y1, x2, y2]` in the image's **natural pixel dimensions**
(the same values as `width`/`height` in `maps.html`).

**What to click:** hover over the **banner label text** on the map, not the
building footprint. The banner is what the player sees and expects to click.

**Two methods:**

### Preview (Mac)
1. Open the map image in Preview
2. Tools → Show Inspector (⌘I)
3. Pixel coordinates show in real time as you hover
4. Note top-left corner of the label text, then bottom-right

### Browser devtools
1. Open `file:///...stoneford/maps/<name>.jpg` in a browser
2. In Console, paste:
```js
document.querySelector('img').addEventListener('mousemove', e => {
  const r = e.target.getBoundingClientRect();
  console.log(Math.round(e.clientX - r.left), Math.round(e.clientY - r.top));
});
```
3. Hover each label; note the coords

**Expected accuracy:** within ±10px on first pass. Test in the browser,
adjust any that feel off. Each `coords` entry in the JSON is one line —
easy to edit manually.

---

## Step 3b — Add neighbor bands (optional)

Neighbor bands appear as arrow tabs on the edges of the map, linking to
adjacent maps or opening off-map location drawers. Add a top-level
`"neighbors"` array to the map's JSON file:

```json
{
  "config": { ... },
  "neighbors": [
    { "dir": "n", "label": "The Northern Marches", "href": "../maps.html#northern-marches" },
    { "dir": "w", "label": "Stoneford",             "href": "map-stoneford.html" },
    { "dir": "ne", "label": "The Weeping Stones",   "action": "open-location", "locationId": 12, "edge": "corner" }
  ],
  "locations": [ ... ]
}
```

See `DATA-FORMAT.md § Neighbor bands` for the full field reference including
`edge`, `labelSide`, `type`/`icon`, and multi-entry dropdown behaviour.

---

## Step 4 — Update `maps.html`

Change the map section from a plain image link to an interactive link:

```diff
 <section id="brackenford">
 <h2>Brackenford</h2>
-<a class="map" href="maps/brackenford.jpg"><img ...></a>
+<!-- <p class="note">Click the map to explore locations.</p> -->
+<a class="map" href="interactivemap/map-brackenford.html"><img ...></a>
 </section>
```

Note: `maps.html` is an upstream file — record this patch in
`UPSTREAM-INTEGRATION.md` so it can be re-applied after any upstream merge.

---

## Step 4b — Update the map-picker dropdown (`map-shell.js`)

The header ribbon on every interactive map page shows a dropdown that lists
all maps in the site. This list is maintained in the `ALL_MAPS` array near the
top of `map-shell.js`.

When you convert a new map to interactive you must update this array in two places:

### If the map is already in `ALL_MAPS` as a static entry

Find its entry (it will have `interactive: false` and an `href` pointing to
`../maps.html#section-id`) and change it to:

```js
// Before:
{ name: 'Brackenford', href: '../maps.html#brackenford', interactive: false },

// After:
{ name: 'Brackenford', href: 'map-brackenford.html', interactive: true },
```

### If the map is brand new (not yet listed)

Add a new entry to `ALL_MAPS`. Interactive maps go at the top of the array
(grouped with the other interactive maps); static-only maps go below.

```js
{ name: 'Brackenford', href: 'map-brackenford.html', interactive: true },
```

### Icon behaviour

- `interactive: true` → the folding-map icon (`icon-maps.svg`) appears in gold
  next to the entry in the dropdown.
- `interactive: false` → the icon slot is left empty (blank space for alignment);
  clicking navigates to the `maps.html` anchor for that map.

The active map (the one currently being viewed) is automatically highlighted with
a gold left-border in the dropdown — no extra code needed.

---

## Step 5 — NPC links (optional)

The engine auto-links NPC portraits and names for:
- **Party members** — matched by display name via the `PARTY` roster
- **Named Stoneford NPCs** — matched via the `NPC_HREFS` table in `map-interactive.js`

For NPCs on other maps, add their `id` to the relevant `<article>` in
`npcs.html` and add an entry to `NPC_HREFS` in `map-interactive.js`:

```js
// In map-interactive.js, NPC_HREFS object:
'Brother Orlan': '../npcs.html#brother-orlan',
```

```html
<!-- In npcs.html: -->
<article class="card npc has-portrait" id="brother-orlan">
```

Record any `npcs.html` changes in `UPSTREAM-INTEGRATION.md`.

---

## Step 6 — Add a location image (optional)

Any location can show a full-width image at the top of its drawer:

```json
"image": { "src": "../locations/brackenford.jpg", "caption": "Brackenford" }
```

Path is relative to the map HTML page. Images in `stoneford/locations/` are
available to all maps via `../locations/<file>.jpg`. Map-specific images
(like party art) can go in `stoneford/interactivemap/images/`.

---

## Files to update summary

| File | Required? | Notes |
|------|-----------|-------|
| `interactivemap/map-<name>.html` | ✓ | Copy any `map-*.html`, update `MAP_CONFIG` only (see Step 1) |
| `interactivemap/data/<name>-locations.json` | ✓ | New file |
| `stoneford/maps.html` | ✓ | Change image link to interactive link |
| `interactivemap/UPSTREAM-INTEGRATION.md` | ✓ | Record the maps.html patch |
| `stoneford/npcs.html` | If NPC links needed | Add `id` to article elements |
| `interactivemap/map-interactive.js` | If NPC links needed | Add to `NPC_HREFS` |

---

## Reference files

| File | Purpose |
|------|---------|
| `DATA-FORMAT.md` | Full JSON schema for location entries |
| `UPSTREAM-INTEGRATION.md` | Which upstream files need re-patching after merges |
| `PLAN.md` | Session logs, design decisions, known bugs |
| `map-willip.html` | Template for new map HTML pages (copy and update MAP_CONFIG) |
| `map-shell.js` | Builds the page chrome from MAP_CONFIG; shared by all map pages |
| `data/stoneford-locations.json` | Example of a fully-populated locations file |
