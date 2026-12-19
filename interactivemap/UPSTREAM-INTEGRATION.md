# Upstream Integration Notes

This `interactivemap/` folder is entirely our addition and will never conflict
with upstream repo updates. However, three upstream files have been lightly
modified and must be re-patched after any upstream merge or subtree pull.

The `data/` folder was our addition too, but this could be used by the main project (if we need a data folder, add it to the `interactivemap/data/` location)

---

## Chronicle `<h2 id>` anchor inventory

The map JSON files link into the chronicle pages using `[label](../chronicle-N.html#anchor)`.
The anchors are `<h2 id="...">` elements already present in the upstream HTML files.
If a chronicle page is ever re-authored and a section is renamed or removed, the
corresponding `connections[]` entries in the relevant JSON file must be updated too.

No changes were made to the chronicle HTML files to add these anchors — they already
existed from the original authoring. This section documents them for reference.

### `chronicle-1.html` — The Witch of the Weeping Stones

| Anchor | Section |
|--------|---------|
| `#the-curse-on-the-river` | The Curse on the River |
| `#into-the-barrow` | Into the Barrow |
| `#a-festival-for-the-dead` | A Festival for the Dead |

**Map:** `stoneford-locations.json`

### `chronicle-2.html` — The Black Rider

| Anchor | Section |
|--------|---------|
| `#rumors-of-a-bandit-king` | Rumors of a Bandit King |
| `#the-hunt-for-davin-s-cargo` | The Hunt for Davin's Cargo |
| `#a-trap-on-the-trade-road` | A Trap on the Trade Road |

**Map:** `stoneford-locations.json`

### `chronicle-3.html` — The Fog over Brackenford

| Anchor | Section |
|--------|---------|
| `#the-road-to-brackenford` | The Road to Brackenford |
| `#a-village-gone-quiet` | A Village Gone Quiet |
| `#the-night-of-black-robes` | The Night of Black Robes |
| `#beneath-the-mound` | Beneath the Mound |

**Map:** `brackenford-locations.json`

### `chronicle-4.html` — The King's Grain

| Anchor | Section |
|--------|---------|
| `#the-king-s-grain-convoy` | The King's Grain Convoy |
| `#secrets-of-the-goat-and-gallows` | Secrets of the Goat and Gallows |

**Map:** `stoneford-locations.json`

### `chronicle-5.html` — The Poisoned River

| Anchor | Section |
|--------|---------|
| `#the-road-to-morrowick` | The Road to Morrowick |
| `#day-one-in-morrowick` | Day One in Morrowick |
| `#the-drowned-court-s-servants` | The Drowned Court's Servants |

**Map:** `morrowick-locations.json`

### `chronicle-6.html` — The Crypt of 100 Kings

| Anchor | Section |
|--------|---------|
| `#the-weight-is-yours-now` | The Weight Is Yours Now |
| `#the-healing-arts` | The Healing Arts |

**Map:** `morrowick-locations.json`

### `chronicle-7.html` — The Gnolls of Gristmere

| Anchor | Section |
|--------|---------|
| `#the-road-to-gristmere` | The Road to Gristmere |
| `#the-walled-city` | The Walled City |
| `#the-wild-hunt-at-currin-farm` | The Wild Hunt at Currin Farm |
| `#the-hunt-for-huntmaster-vrak` | The Hunt for Huntmaster Vrak |
| `#the-crown-s-collector` | The Crown's Collector |
| `#a-snowy-night-in-gristmere` | A Snowy Night in Gristmere |
| `#beneath-the-weighing-house` | Beneath the Weighing House |

**Map:** `gristmere-locations.json`

---

## `handouts.html` anchor inventory

The map JSON files link into handout entries using `[label](../handouts.html#id)`.
Each `<details id="...">` on the handouts page is a valid anchor target. The page
has a JavaScript handler that opens and scrolls to the target on hash navigation.
If a handout entry is renamed or removed, the corresponding `connections[]` entries
in the JSON files must be updated.

| Anchor | Handout | Used in |
|--------|---------|---------|
| `#isolde` | The Journal of Sister Isolde | `brackenford-locations.json` (ids 6, 7, 10) |
| `#register` | The Bailiff's Visitor Register | `morrowick-locations.json` (id 3) |
| `#court` | The Two Drowned Court Letters | `morrowick-locations.json` (id 3) |
| `#flan` | The Flan Before Contact | `morrowick-locations.json` (id 4) |
| `#stones` | Notes Toward a Theory of Standing Stone Function | `morrowick-locations.json` (id 4) |
| `#enemies` | On the Enemies of the Flan | `morrowick-locations.json` (id 4) |
| `#charge` | On the Charge of the Sleepers | `morrowick-locations.json` (id 4) |
| `#menhirs` | On the Sacred Menhirs of the Eastern Reaches | `morrowick-locations.json` (id 2) |
| `#catalogue` | A Catalogue of Flan Sacred Sites | `morrowick-locations.json` (id 2) |
| `#sila` | The Journal of Sila | `morrowick-locations.json` (id 20) |
| `#assessment` | Public Notice of Assessment and Penalties | `gristmere-locations.json` (id 5) |
| `#writ` | The Bailiff of Gristmere's Writ | `gristmere-locations.json` (id 5) |
| `#tally` | Weighing House Cart Tally | `gristmere-locations.json` (id 6) |
| `#drover` | Aldus Vance's Drover's Book | `gristmere-locations.json` (id 6) |
| `#currin` | Currin Farm Notice of Assessment | `gristmere-locations.json` (id 15) |
| `#venom` | The Message to Huntmaster Vrak | `gristmere-locations.json` (id 18) |
| `#ore-levy` | The Collector's Private Ore Levy Account | `gristmere-locations.json` (id 6) |

---

## `flan.html` anchor inventory

The map JSON files link into the Flan language page using `[label](../flan.html#anchor)`.
These appear in both `connections[]` entries and sparingly as inline links in `history[]`
prose where Flan words or phrases are directly encountered.
If a section is renamed on `flan.html`, the corresponding entries must be updated.

| Anchor | Section | Used in |
|--------|---------|---------|
| `#names` | Names and Titles (Vael, Thrommel, Valdrek, Menhir, Brynn-keth, Drenavar) | `morrowick-locations.json` (ids 20, 21), `stoneford-locations.json` (id 7) |
| `#oath` | The Steward's Oath | `morrowick-locations.json` (id 20) — also inline in `history[]` |
| `#prayer` | Father Dumont's Prayer | `morrowick-locations.json` (ids 2, 21) — also inline in `history[]` |
| `#words` | Word List | Not currently linked (reference only) |

---

## `gods.html` anchor inventory

Links use `[label](../gods.html#id)` — both in `connections[]` and sparingly
inline in prose where a god is first named significantly.
If a card is renamed or removed, update the corresponding JSON entries.

| Anchor | God | Used in |
|--------|-----|---------|
| `#beory` | Beory | `morrowick-locations.json` (id 2) |
| `#cuthbert` | St. Cuthbert | `stoneford-locations.json` (id 2), `brackenford-locations.json` (id 3) |
| `#iuz` | Iuz | `gristmere-locations.json` (id 18) |
| `#lydia` | Lydia | `gristmere-locations.json` (id 15) |
| `#olidammara` | Olidammara | — (see Ralishaz note below) |
| `#ralishaz` | Ralishaz | `stoneford-locations.json` (id 2) — inline only |
| `#raven-queen` | Raven Queen | `stoneford-locations.json` (id 7) |

**Ralishaz vs. Olidammara continuity note:**
Chronicle text and `npcs.html` describe Jacques as a cleric of Olidammara — this is
a continuity error; his god is Ralishaz. Do **not** correct the upstream files.
The correction lives only in `interactivemap/` data: the Church of St. Cuthbert entry
in `stoneford-locations.json` (id 2) `known[]` correctly reads *"His divine power
actually comes from Ralishaz."* — that phrase links to `#ralishaz`. Do not add
`#olidammara` links anywhere in the map data.

---

## Files that need re-patching after an upstream update

### 0. `stoneford/interactivemap/map-shell.js` — `ALL_MAPS` registry

The header ribbon dropdown lists every map in the site. Its source of truth is the
`ALL_MAPS` array near the top of `map-shell.js` — **not** `maps.html` itself.

If a map is **added, renamed, or removed** in `maps.html`, the corresponding entry
in `ALL_MAPS` must be updated too:

| Situation | Action |
|-----------|--------|
| New static map added to `maps.html` | Add `{ name: '…', href: '../maps.html#section-id', interactive: false }` to `ALL_MAPS` |
| Static map converted to interactive | Change entry: `interactive: true`, update `href` to `'map-<name>.html'` |
| Map renamed in `maps.html` | Update `name` field in matching `ALL_MAPS` entry |
| Map `<section id>` changed in `maps.html` | Update `href` fragment in matching static `ALL_MAPS` entry |
| Map removed from `maps.html` | Remove the entry from `ALL_MAPS` |

See `NEW-MAP-GUIDE.md` Step 4b for the full procedure.

---

### 1. `stoneford/maps.html`

**Change:** All interactive and stub map links point into our subfolder.

```diff
 <section id="stoneford">
 <h2>Stoneford</h2>
-<a class="map" href="maps/stoneford.jpg">...
+<a class="map" href="interactivemap/map-stoneford.html">...
```

```diff
 <section id="willip">
 <h2>Willip</h2>
-<a class="map" href="maps/willip.jpg">...
+<a class="map" href="interactivemap/map-willip.html">...
```

```diff
 <section id="brackenford">
 <h2>Brackenford</h2>
-<a class="map" href="maps/brackenford.jpg">...
+<!-- <p class="note">Click the map to explore locations.</p> -->
+<a class="map" href="interactivemap/map-brackenford.html">...
```

```diff
 <section id="morrowick">
 <h2>Morrowick</h2>
-<a class="map" href="maps/morrowick.jpg">...
+<!-- <p class="note">Click the map to explore locations.</p> -->
+<a class="map" href="interactivemap/map-morrowick.html">...
```

```diff
 <section id="gristmere">
 <h2>Gristmere</h2>
-<a class="map" href="maps/gristmere.jpg">...
+<a class="map" href="interactivemap/map-gristmere.html">...
```

```diff
 <section id="brackenveil">
 <h2>Stoneford, Brackenford and the Brackenveil</h2>
-<a class="map" href="maps/brackenveil.jpg">...
+<a class="map" href="interactivemap/map-brackenveil.html">...
```

```diff
 <section id="northern-reaches">
 <h2>Gristmere, Northern Reaches</h2>
-<a class="map" href="maps/gristmere-north.jpg">...
+<a class="map" href="interactivemap/map-gristmere-north.html">...
```

```diff
 <section id="eastern-furyondy">
 <h2>Eastern Furyondy</h2>
-<a class="map" href="maps/eastern-furyondy.jpg" width="3840" height="2160">...
+<a class="map" href="interactivemap/map-eastern-furyondy.html" width="2560" height="1440">...
```

```diff
 <section id="northern-marches">
 <h2>The Northern Marches</h2>
-<a class="map" href="maps/northern-marches.jpg">...
+<a class="map" href="interactivemap/map-northern-marches.html">...
```

---

### 2. `stoneford/party.html`

**Change:** `id` attributes added to each party member `<article>` so the
portrait popover "View character →" links can anchor directly to the right card.

| id | Article |
|----|---------|
| `dell` | Dell Avi'Oso |
| `frances` | Frances Smith |
| `vesper` | Vesper Stormshadow |
| `jacques` | Brother Jacques IV |
| `aether` | Aether |
| `theron` | Theron Lydane |
| `topher` | Topher McMeadow |

Example diff for each card:
```diff
- <article class="card">
+ <article class="card" id="dell">
```

---

### 3. `stoneford/npcs.html`

**Change:** `id` attribute added to every NPC `<article>` on the page (all 58 cards,
all sections) so that any card can be deep-linked from the interactive map drawer.

The pattern is consistent across all articles regardless of whether they have a portrait:
```diff
- <article class="card npc has-portrait">
+ <article class="card npc has-portrait" id="slug-here">
```

IDs follow the slug convention: lowercase, spaces → hyphens, punctuation dropped
(e.g. `Bailiff Gisela Bigge` → `bailiff-gisela-bigge`).  Exceptions:
- `Jasper Tygurai` → `jasper` (short id, legacy)
- `Sally and Robert Currin` → `sally-and-robert-currin` (shared card)
- `Ma'am Rowan` → `maam-rowan` (apostrophe dropped)
- `Maud "Three-Penny" Kress` → `maud-three-penny-kress` (quotes dropped)
- `Bailiff X` prefixes are **kept** in the slug (`bailiff-gisela-bigge`)

Full id list by section:

**Stoneford:** `jasper`, `brother-aldred`, `ser-harwin`, `joran-the-reeve`,
`maam-rowan`, `maud-three-penny-kress`, `captain-eric-vale`, `father-brennan`,
`osric-dane`, `garrick-harl`, `syfka-the-witch`

**On the Road:** `davin-aldric`, `torvald-brim`, `brother-clarke`, `ser-caldus`,
`denholm-ashe`, `aldofo`, `the-frankl-family`

**Brackenford:** `ser-dathen-haelwick`, `brother-orlan`, `elder-mortwyn`,
`tollan-redcap`, `widow-gorman`, `isolde`

**Morrowick:** `father-gray-dumont`, `bailiff-gisela-bigge`, `brook-custer`,
`friderich-zimmermann`, `hermann-ponty`, `birch-de-challon`, `courtney-cambray`,
`lucie-krieger`

**Crypt of 100 Kings:** `sila`, `vrath`, `halden`

**Gristmere:** `luella-de-bethencourt`, `awarnach-de-bethencourt`,
`maud-finch`, `ferrin-cambray`, `idina-de-bauvais`, `osmund-pike`,
`sally-and-robert-currin`, `skarn-the-red-jawed`, `huntmaster-vrak`, `prentis-vole`,
`caterina-fitzroy`, `rowan-roger-reviers`, `edward-de-civille`, `kessel-duchamp`,
`hendrick-thibault`, `mathilde-ferrars`, `aldus-vance`

**Willip:** `baron-kellan-tervish`

**Heard Of:** `king-belvoir-iv`, `brother-halveth`, `the-still-eye`, `the-factor`,
`venom`

---

### 4. `stoneford/gods.html`

> The original gods.html had very long lines, causing truncation when investigating (similar to the wheat SVG icon), may need to use scripting to repair this file with new lines first.  

**Change:** `id` attribute added to every god `<article>` on the page (all 38 cards —
37 in `#oerth`, 1 in `#forgotten`) so that any card can be deep-linked from the
interactive map drawer. Cards were also expanded from single-line blobs to
properly indented multi-line HTML.

The pattern applied to every article:
```diff
- <article class="card entry god">
+ <article class="card entry god" id="slug">
```

IDs match the SVG filename convention (`gods/<slug>.svg`):

**#oerth:** `beory`, `berei`, `boccob`, `celestian`, `cuthbert`, `delleb`,
`ehlonna`, `erythnul`, `fharlanghn`, `fortubo`, `heironeous`, `hextor`,
`incabulos`, `istus`, `iuz`, `kord`, `kurell`, `lendor`, `lydia`, `moradin`,
`nerull`, `obad-hai`, `olidammara`, `pelor`, `pholtus`, `procan`, `ralishaz`,
`rao`, `sehanine`, `stratis`, `syrul`, `tharizdun`, `trithereon`, `ulaa`,
`vecna`, `wee-jas`, `zodal`

**#forgotten:** `raven-queen`

The seven IDs actively linked from map JSON data are documented in the
`## gods.html anchor inventory` section above.

---

### 5. `stoneford/locations.html`

**Change:** `id` attribute added to every location `<article class="card place">` on
the page (all 26 cards, all sections) so that any card can be deep-linked and scraped.

The pattern:
```diff
- <article class="card place">
+ <article class="card place" id="slug-here">
```

IDs follow the slug convention: lowercase, spaces → hyphens, punctuation dropped.
Exceptions / notes:
- `Stoneford` (the village card) → `stoneford-village` (avoids clash with section id `#stoneford`)
- `Brackenford` (the village card) → `brackenford-village` (avoids clash with section id `#brackenford`)
- `Morrowick` (the town card) → `morrowick` (section id is also `morrowick` — harmless, different element)
- `Gristmere` (the town card) → `gristmere` (same rationale)
- `König's School` → `konigs-school` (ö → o, apostrophe dropped)
- `The Church of St. Cuthbert` (Stoneford) → `the-church-of-st-cuthbert`
- `The Church of St. Cuthbert of Brackenford` → `the-church-of-st-cuthbert-brackenford`

Full id list by section:

**Stoneford:** `stoneford-village`, `the-riverside`, `the-goat-and-gallows`,
`the-church-of-st-cuthbert`, `the-guard-tower`, `the-old-lantern-house`,
`the-standing-stone`, `the-haunted-river`, `the-weeping-stones`

**West of Stoneford:** `the-old-flannish-temple`, `the-brackenveil-forest`,
`the-bell-and-buckle`, `the-logging-camp`

**Brackenford:** `brackenford-village`, `the-church-of-st-cuthbert-brackenford`,
`the-crooked-oar-inn`, `the-flannish-mound`

**Morrowick:** `the-roadside-standing-stone`, `morrowick`, `the-minotaur-and-the-labyrinth`,
`the-temple-of-beory`, `konigs-school`, `the-bailiffs-office`,
`the-old-flan-bridge`, `the-crypt-of-100-kings`

**Gristmere:** `gristmere`, `the-plowing-rooster`, `the-weighing-house`,
`currin-farm`, `the-thistlemoor-forest`

---

## Our files (never touch upstream)

Everything under `stoneford/interactivemap/` is ours:

```
interactivemap/
  map-atlas.html               — Map Atlas (geographic overview of all maps)
  map-willip.html              — Willip interactive map page
  map-stoneford.html           — Stoneford interactive map page
  map-brackenford.html         — Brackenford interactive map page
  map-morrowick.html           — Morrowick interactive map page
  map-gristmere.html           — Gristmere interactive map page
  map-gristmere-north.html     — Gristmere North interactive map page
  map-brackenveil.html         — Brackenveil interactive map page
  map-eastern-furyondy.html    — Eastern Furyondy interactive map page
  map-northern-marches.html    — The Northern Marches interactive map page
  README.MD                    — developer guide (folder structure, key references)
  UPSTREAM-INTEGRATION.md      — this file
  css/
    map-interactive.css        — shared map engine styles
    map-page.css               — map page chrome (nav flyout, toolbar, flair)
  js/
    map-interactive.js         — shared map engine (LOCATION_ICONS, renderer, drawer)
    map-shell.js               — page header, nav ribbon, ALL_MAPS registry
    md-links.js                — inline markdown link/image resolver
  data/
    willip-locations.json              — Willip location data
    stoneford-locations.json           — Stoneford location data
    brackenford-locations.json         — Brackenford location data
    morrowick-locations.json           — Morrowick location data
    gristmere-locations.json           — Gristmere location data
    gristmere-north-locations.json     — Gristmere North location data
    brackenveil-locations.json         — Brackenveil location data (stub)
    eastern-furyondy-locations.json    — Eastern Furyondy location data
    northern-marches-locations.json    — Northern Marches location data
    gods-data.json             — generated: god slugs, names, hrefs, aliases
    npcs-data.json             — generated: NPC ids, names, hrefs, portraits, bios
    party-data.json            — generated: party member keys, labels, portraits, hrefs
    location-index.json        — generated: cross-map slug/id index for all active maps
    locations-page-data.json   — generated: card data for locations.html
  images/
    *.png / *.jpg / *.svg      — image assets used directly by map pages
  scripts/                     — Python utility scripts (not served by GitHub Pages)
    extract-bmp-coords.py      — extract hotspot coords from a BMP overlay
    extract-gods-data.py       — gods.html → data/gods-data.json
    extract-npcs-data.py       — npcs.html → data/npcs-data.json
    extract-party-data.py      — party.html → data/party-data.json
    extract-location-index.py  — inject slugs into *-locations.json + build location-index.json
    extract-locations-page-data.py — locations.html → data/locations-page-data.json
  docs/
    DATA-FORMAT.md             — JSON schema reference and full type vocabulary
    NEW-MAP-GUIDE.md           — step-by-step guide for adding a new map
    CLEANUP-PLAN.md            — resolved and pending cleanup items
    CAROUSEL-PLAN.md           — image carousel implementation notes
    GODS-PLAN.md               — gods data integration notes
    NEIGHBOR-BANDS-PLAN.md     — neighbour-band feature notes
    REFERENCE-SYSTEM-PLAN.md   — reference/linking system notes
```

**Assets added to the upstream `stoneford/art/` directory** (must be included in any fork/PR):

```
stoneford/art/
  icon-atlas.svg   — 2×2 grid-of-tiles icon for the Map Atlas nav entry and map picker
```

**Project-root resources (outside the root (may be named `stoneford/` in a _working copy_ of the fork), not part of the fork):**

```
data/icons/     — SVG source palette; icons are inlined into js/map-interactive.js
plans/PLAN.md   — running session log and design notes
```

---

## Forking checklist — before opening a PR to the original project

This folder is designed to drop cleanly into the root of the fork. Run through
this list before submitting:

1. **`interactivemap/` folder** — copy the whole folder to the fork root.
   No path changes needed inside it; all internal `../` refs resolve correctly
   from one level below the site root.

2. **Patch three upstream files** — apply the diffs documented in this file to
   `maps.html`, `party.html`, and `npcs.html` at the fork root.
   See the individual sections above for exactly what changed.

3. **Verify `data-url` attributes in `map-*.html`** — each HTML page passes a
   relative path to its JSON data file (e.g. `data="data/stoneford-locations.json"`).
   Confirm these are relative (not absolute), which they should be, so they
   resolve correctly from any host or subdomain.

4. **`scripts/` Python scripts** — already use `Path(__file__).parent` chains,
   so they resolve correctly whether the project root is `stoneford/` (local
   working copy) or `/` (fork root). No path changes needed.

5. **`data/icons/` and `plans/`** — these live outside `stoneford/` in the
   local working copy and are **not** part of the fork. They are local dev
   resources only (SVG palette, session notes). Do not include them in the PR.

6. **GitHub Pages** — confirm the fork serves from the repo root (not a
   `docs/` subfolder). `scripts/` will be accessible via Pages URL but
   contains only `.py` files, so no security concern — it just won't do
   anything if fetched.

7. **Future upstream merges** — after the friend accepts the PR, any future
   upstream changes to `maps.html`, `party.html`, or `npcs.html` will need
   the patches re-applied. Keep a local branch with the patch diffs to make
   this straightforward.
