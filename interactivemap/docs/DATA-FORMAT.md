# Location Data Format — Interactive Maps

This document defines the JSON schema used for all interactive map location data
files (e.g. `data/willip-locations.json`). It is the authoritative reference for
adding new maps or enriching existing entries.

---

## File naming

```
data/<mapname>-locations.json
```

Each map has exactly one file. The file is a JSON object with two top-level keys:

```jsonc
{
  "config": {
    // Map-level feature flags (all optional)
    "anchor_debug": true,    // show anchor debug widget in drawer (defaults false)
    "no_auto_focus": false   // allow automatic map panning when a location is opened
                             // via deep-link, popstate, openLocationById, or loc-ref click.
                             // Defaults to true (auto-panning suppressed). Set false to
                             // re-enable auto-panning for this map.
                             // A ⊙/↔ button in the drawer header always lets the user
                             // manually center or reset zoom regardless of this setting.
                             // Per-location no_scroll:true continues to work independently.
  },
  "locations": [
    // ... array of location objects (see Full schema below)
  ]
}
```

---

## Full schema

The following describes a single entry in `locations[]`:

```jsonc
{
  // ── Identity ──────────────────────────────────────────────────────────────
  "id":    1,                    // integer, unique within the file, 1-based
  "name":  "The Friar and the Cheetah",  // display name (title case)
  "type":  "tavern",             // type key — see Type Vocabulary below
                                 // omit or "" if no meaningful type

  // ── Location image (optional) ─────────────────────────────────────────────
  // Rendered full-width at the top of the drawer, before all sections.
  // src:     path relative to the map HTML page (e.g. "images/foo.png")
  // caption: optional caption line shown below the image
  "image": { "src": "images/WardensOfStoneford.png", "caption": "The Wardens at the Standing Stone" },

  // ── Location images — carousel (optional) ─────────────────────────────────
  // When present, overrides the singular "image" field.
  // Two or more entries render as a carousel with prev/next buttons and dot indicators.
  // A single-entry array renders identically to the singular "image" field (no carousel chrome).
  // src:     path relative to the map HTML page — same rules as "image"
  // caption: optional caption shown below the slide
  // anchor:  optional CSS object-position hint (see table below); omit → "center"
  //          Allowed: "center" | "left" | "right" | "top" | "bottom"
  //                   "top-left" | "top-right" | "bottom-left" | "bottom-right"
  //          Mapped to CSS object-position:
  //            center       → center center    left         → left center
  //            right        → right center     top          → center top
  //            bottom       → center bottom    top-left     → left top
  //            top-right    → right top        bottom-left  → left bottom
  //            bottom-right → right bottom
  //          Array form [x,y] is reserved (not implemented) — falls back to center.
  "images": [
    { "src": "../locations/crooked-oar.jpg", "caption": "The Crooked Oar Inn" },
    { "src": "../scenes/part-3-1.jpg",       "caption": "Vesper watches hooded figures in the fog", "anchor": "top" }
  ],

  // ── Pinned (optional) ─────────────────────────────────────────────────────
  // Controls sort tier in the ☰ Locations list. Three valid values:
  //   true / "top"   — sorts before all alphabetical entries (original JSON
  //                    order preserved among multiple pinned entries).
  //                    Use for town/region overview entries.
  //   "bottom"       — sorts after all alphabetical entries.
  //                    Use for road/exit entries (type:"road").
  //   omitted/false  — default alphabetical sort (articles/prepositions stripped).
  "pinned": true,

  // ── Map coordinates (optional) ────────────────────────────────────────────
  // Bounding box in natural pixel dimensions of the map image.
  // Format: [x1, y1, x2, y2] — top-left to bottom-right, same order as HTML <area coords>.
  // Destructure in JS: const [x1, y1, x2, y2] = loc.coords;
  //
  // coords may be OMITTED for locations that exist in the world but have no
  // specific pin on the map image (e.g. a ruin outside the map boundary, or
  // a location not yet placed). Such entries still appear in the ☰ Locations
  // list and open the drawer when clicked — they just have no hotspot rect.
  // If gm.hidden is also true, the entry is suppressed everywhere.
  "coords": [933, 56, 1123, 82],

  // ── Notable (optional) ────────────────────────────────────────────────────
  // When true, renders a filled gold dot in the ☰ Locations list beside this
  // entry. Use for the location where the party currently is, or for plot-
  // significant locations you want to call out at a glance.
  // Omit (or false) for all other locations — no dot is shown; a blank spacer
  // of identical width keeps the type icon column aligned.
  "notable": true,

  // ── Hotspot variant (optional) ────────────────────────────────────────────
  // Controls which SVG class is applied to the coords rect.
  // Omit for normal behaviour (hotspot-known / hotspot-unknown based on content).
  //
  // "legend" — used for map title text and named geographic label areas printed
  //            directly on the map image (e.g. "Gristmere", "River Vallorca",
  //            "Nyr Dyv"). Renders as hotspot-legend: invisible overlay, no fill,
  //            no stroke, cursor:pointer. Clicking opens the drawer just like a
  //            normal known hotspot. The entry also appears in the ☰ Locations
  //            list regardless of content.
  //
  //            Measure the bounding box in GIMP: position (x, y) + size (w, h)
  //            → coords: [x, y, x+w, y+h]
  "hotspot": "legend",

  // ── Description ───────────────────────────────────────────────────────────
  // Plain, world-facing description of the place (DM-neutral).
  // Single string (one paragraph) OR array of strings (multiple paragraphs).
  // Supports inline markup — see Markup Syntax below.
  "desc": "Far north end, near the lake shore. Largest inn in Willip.",

  // ── What the party knows ──────────────────────────────────────────────────
  // Things the party currently knows or has reason to know about this place.
  // Array of strings — each element renders as a separate paragraph.
  // Supports inline markup.
  // Use [] when nothing is known yet.
  "known": [
    "Bertolf Herrmann keeps it.",
    "Prices run high for the north quarter — expect 5 sp/night for a private room."
  ],

  // ── Shorthand section fields ──────────────────────────────────────────────
  // These are zero-config presets for the most common section types.
  // Each is equivalent to a sections[] entry with preset style/label/icon.
  // See "Shorthand section presets" below for the full equivalence table.
  // All may be omitted or set to [] when not needed.

  // Unconfirmed things heard about this place. Rendered as an italic list.
  "rumors": [
    "A sailor was heard saying the Baron hasn't been seen in the castle for a tenday.",
    "[[Jacques]] is said to still owe money here from his last visit."
  ],

  // Background history or world lore. DM-facing context. Rendered muted.
  "history": [
    "The inn was founded in 541 CY by Bertolf's grandfather.",
    "The upper floor's locked room has changed hands six times in the last decade."
  ],

  // Links to related locations (same map or other maps). Rendered as a link list.
  // Each item is markup text — use {{id}}, {{map:id|name}}, or [label](url).
  // Can also be free prose if links aren't appropriate.
  "connections": [
    "{{17|Minotaur Lending}} — Hayden Duval holds debts connected to this inn.",
    "{{11|Castle Willip}} — the Baron's seat; relevant to the locked upstairs room."
  ],

  // ── Custom sections ───────────────────────────────────────────────────────
  // For anything that doesn't fit the named fields above.
  // Rendered in array order, after the shorthand fields, before npcs.
  // Each section:
  //   label:     heading text (plain text, no markup) — required
  //   text:      array of paragraph strings (markup supported) — required
  //   subtitle:  optional secondary line under the label (plain text)
  //   format:    space-separated rendering hints — see Section Formats below
  //   icon:      icon to show on the label — either a type vocabulary key (e.g. "gaming")
  //              or a raw inline SVG string. The vocabulary is based on Willip map types
  //              and may be extended for future maps.
  //   collapsed: if true, section starts collapsed with a "Show" toggle (default: false)
  "sections": [
    {
      "label": "Rooms & Rates",
      "subtitle": "as of 587 CY",
      "icon": "bank",
      "text": [
        "Private rooms: 5 sp/night. Common bed: 1 sp/night.",
        "Hot bath available for 2 cp extra."
      ]
    },
    {
      "label": "Notice posted at the bar",
      "format": "handout",
      "collapsed": true,
      "text": [
        { "block": "parchment", "lines": ["No credit extended.", "By order of the management."] }
      ]
    }
  ],

  // ── Persons of Note ───────────────────────────────────────────────────────
  // People associated with this location. Always rendered last.
  //   name:          display name — plain text only, no markup
  //   role:          optional short label shown as a badge (e.g. "Innkeeper", "Cleric")
  //   portrait:      optional explicit image path (relative to the map HTML page).
  //                  When omitted, the engine derives ../npc/<slug>.jpg from the name.
  //                  Use this for party members whose portraits live in ../images/.
  //                  Ignored if images[] is present.
  //   images[]:      optional array of { src, caption } objects — same shape as the
  //                  location-level images[]. When present and non-empty, the NPC
  //                  portrait area is rendered as a carousel (single-entry = no
  //                  chevrons; multi-entry = full carousel). Takes priority over
  //                  portrait/slug resolution.
  //   portraitIndex: optional integer (default 0). Which slide to open the carousel
  //                  on. Meaningful only when images[] is present; silently ignored
  //                  on the slug/portrait path (which is always a single image).
  //   portraitStyle: optional — controls how images[] is rendered.
  //                  "mini" (default, omit to get): 56×56px slot carousel, same
  //                  physical size as a regular portrait. Prev/next arrows appear
  //                  on hover; 4px dot pips at the bottom.
  //                  "wide": full-width carousel above the NPC name/note block,
  //                  using the same infrastructure as location images[]. Default
  //                  anchor "top" (favours head region). Use for scene-level art.
  //   href:          optional explicit link URL for the portrait and name.
  //                  When omitted, the engine auto-resolves via the PARTY roster (by
  //                  label match) or the NPC_HREFS table (by name match). Only needed
  //                  for NPCs not covered by either lookup.
  //                  Set to false (boolean) to suppress all link resolution — the name
  //                  renders as plain text and the portrait is not linked. Use for NPCs
  //                  who have no entry in npcs.html and should not appear to be linked.
  //   note:          free text — supports inline markup
  "npcs": [
    {
      "name": "Bertolf Herrmann",
      "role": "Innkeeper",
      "note": "Dwarf, 93. Runs the inn with quiet efficiency. Served in the Watch before retiring."
    },
    {
      "name": "Prentis Vole",
      "role": "Crown's Collector",
      "images": [
        { "src": "../npc/prentis-vole-human.jpg", "caption": "Prentis Vole — human form" },
        { "src": "../npc/prentis-vole.jpg",       "caption": "Prentis Vole — transformed" }
      ],
      "portraitIndex": 0,
      "note": "Example of a carousel NPC portrait. Opens on the human portrait; player can arrow to the transformed form."
    }
  ],

  // ── GM / DM metadata ──────────────────────────────────────────────────────
  // Optional object for game-master/dungeon-master control data.
  // "gm" is the universal key; "dm" is the D&D-specific alias.
  // If both are present, "dm" properties override "gm" properties.
  // None of these fields are ever rendered to the player-facing UI.
  //
  //   hidden:  true  → hotspot is invisible and drawer never opens,
  //                    regardless of content. Use while a location is
  //                    being drafted or is not yet player-facing.
  //            false → normal visibility rules apply (default).
  //   notes:   array of strings — private DM reminders, never rendered.
  //   status:  editorial flag: "draft" | "ready" | "done"
  //            (no rendering effect; for author bookkeeping only)
  "gm": {
    "hidden": false,
    "notes": ["Bertolf knows more than he lets on — hook for session 9."],
    "status": "ready"
  }
  // "dm": { ... }  — same shape; overrides gm if both present
}
```

---

## Minimal entry

```json
{ "id": 49, "name": "Example Place", "type": "shop",
  "coords": [400, 500, 520, 520],
  "desc": "", "known": [], "npcs": [] }
```

A location is treated as **unknown** (invisible hotspot, no drawer) when **all**
renderable content fields are empty: `desc`, `known`, `rumors`,
`history`, `connections`, `sections`, and `npcs`.

A location can also be explicitly hidden regardless of content using `gm.hidden: true`
(or `dm.hidden: true`). This takes precedence over all content — use it while
drafting entries that aren't ready to be player-facing yet.

Set `"no_scroll": true` on a location to open its drawer **without panning the map** to
center on it. Use this for entries like the map's own title label, where the hotspot is
decorative and repositioning the view would be disorienting:

```json
{ "id": 1, "name": "Stoneford", "type": "map", "coords": [400, 300, 600, 340],
  "no_scroll": true, "desc": "..." }
```

---

## Type vocabulary

The `"type"` field on a location entry controls which icon and label appear in
the list, tooltip, and drawer header. The renderer looks it up in three tables
in `js/map-interactive.js`: `LOCATION_ICONS` (SVG strings), `LOCATION_LABELS`
(human-readable labels), and `LOCATION_ALIASES` (alias → primary key).

### Primary keys

Use these as the canonical `"type"` value in JSON data files:

| `type` key      | Label                     | Icon source          | Typical uses |
|-----------------|---------------------------|----------------------|--------------|
| `tavern`        | Tavern                    | mug/barrel (inline)  | Taprooms, dives, drinking houses |
| `inn`           | Inn                       | bed (inline)         | Lodging-first establishments — inns, wayside houses |
| `temple`        | Temple / Shrine           | `shrine.svg`         | Temples, shrines, monasteries |
| `pagoda`        | Pagoda                    | `shrine.svg`         | Pagoda-form temples and tiered tower shrines — replace when a tiered-tower SVG is available |
| `castle`        | Castle / Manor            | `castle.svg`         | Keeps, castles, fortified manors |
| `market`        | Market / District         | `market.svg`         | Open markets, market squares, districts |
| `guild`         | Guild / Trade             | `government.svg`     | Trade guilds, merchant houses, craft companies |
| `bank`          | Bank / Lending            | `bank.svg`           | Banks, money-changers, lending houses |
| `gaming`        | Gaming House              | `dice.svg`           | Casinos, gaming halls |
| `shop`          | Shop / Specialist         | `shop.svg`           | General stores, specialist shops, diviners |
| `warehouse`     | Warehouse                 | `warehouse.svg`      | Storage, docks, cargo yards |
| `school`        | School                    | `book.svg`           | Schools, academies, libraries |
| `residence`     | Residence                 | `house.svg`          | Homes, flats, squats |
| `farm`          | Farm                      | `wheat-upright.svg`  | Farms, homesteads, agricultural holdings |
| `ruin`          | Ruin                      | `arch-square.svg`    | Ruined buildings, abandoned structures |
| `landmark`      | Landmark                  | `star-8-point.svg`   | Monuments, town overviews, notable features with no better type |
| `water`         | Water / River             | `water.svg`          | Rivers, lakes, waterways |
| `forest`        | Forest / Copse            | `tree.svg`           | Forests, woodlands, copses |
| `harbor`        | Harbor                    | `harbor.svg`         | Harbours, dockmaster offices, waterfronts |
| `gate`          | Gate                      | `arch.svg`           | Town gates, river gates, fortified entrances |
| `stable`        | Stable                    | `horseshoe.svg`      | Stables, ostlers, corrals |
| `mine`          | Mine / Quarry             | `cave-alt.svg`       | Mines, quarries, cave entrances |
| `mountain`      | Mountain / Hills          | `mountain.svg`       | Open mountain or hill terrain with no cave |
| `mountain_cave` | Mountain Cave             | `mountain-cave.svg`  | Mountain with a visible cave opening |
| `standing_stone`| Standing Stone            | `standing-stone.svg` | Menhirs, standing stones, monoliths |
| `hospital`      | Hospital                  | cross (inline)       | Hospitals, infirmaries |
| `road`          | Road / Route              | `road.svg`           | Named roads, wagon trails, settlement exits — always pair with `"pinned": "bottom"` |
| `charity`       | Soup Kitchen / Almshouse  | `soup.svg`           | Soup kitchens, almshouses, charitable establishments |
| `camp`          | Camp                      | `tent.svg`           | Camps, temporary settlements |
| `map`           | Map                       | folding map (inline) | Neighbour-band tab that links to another interactive map — do not use on regular locations |
| `town`          | Town / Settlement         | `village.svg`        | Town or settlement reachable from this map — used in neighbour bands |
| `arch_bridge`   | Bridge                    | `arch-bridge.svg`    | Stone arch bridge, crossing, aqueduct |
| `arch_bridge_water` | Bridge                | `arch-bridge-water.svg` | Arch bridge over water (includes wavy water line) |

Omit `type` (or set `""`) if no category fits cleanly.

### Aliases

You can set `"type"` to any alias and it resolves transparently to the primary
key — no SVG duplication needed. Aliases let you describe the icon by concept,
descriptor, or use case:

| Alias(es) | Resolves to |
|-----------|-------------|
| `book`, `read`, `note`, `library`, `academy`, `college` | `school` |
| `pub`, `bar`, `alehouse` | `tavern` |
| `lodge`, `hostel` | `inn` |
| `shrine`, `chapel`, `church`, `monastery` | `temple` |
| `keep`, `manor`, `fort`, `fortress` | `castle` |
| `cave`, `quarry` | `mine` |
| `cave_mountain` | `mountain_cave` |
| `tent`, `campsite` | `camp` |
| `alms`, `soup`, `kitchen`, `almshouse` | `charity` |
| `bazaar`, `stall` | `market` |
| `horse`, `corral` | `stable` |
| `homestead`, `wheat` | `farm` |
| `dock`, `wharf`, `port` | `harbor` |
| `entrance` | `gate` |
| `abandoned` | `ruin` |
| `infirmary`, `healer` | `hospital` |
| `store`, `merchant` | `shop` |
| `trade` | `guild` |
| `lender` | `bank` |
| `storage`, `depot` | `warehouse` |
| `route`, `trail`, `path` | `road` |
| `star` | `landmark` |
| `menhir` | `standing_stone` |
| `city`, `village`, `hamlet` | `town` |
| `bridge`, `arches`, `aqueduct` | `arch_bridge` |
| `bridge_water`, `aqueduct_water` | `arch_bridge_water` |

### Adding a new type

1. **Check `data/icons/` first** — there may already be an SVG that fits.
2. **Prepare the SVG** — strip wrapper groups and editor metadata; set
   `width="1em" height="1em" fill="currentColor" aria-hidden="true"` on the
   root `<svg>`. For cutout shapes use `fill-rule="evenodd"` on a combined path
   rather than `fill="#fff"` interior paths where possible.
3. **Add to `LOCATION_ICONS`** in `js/map-interactive.js` — inline SVG string.
4. **Add to `LOCATION_LABELS`** in the same file — human-readable label string.
5. **Optionally add aliases** to `LOCATION_ALIASES` in the same file.
6. **Set `"type": "newkey"`** on the relevant location entries in JSON data files.
7. **Document it** in this table.
8. (Recommended) **Validate JSON** before committing (this lists locations that may change with time, so this is an example node script):
   ```sh
   node -e "
   ['stoneford','brackenford','morrowick','gristmere','willip'].forEach(m => {
     JSON.parse(require('fs').readFileSync('stoneford/interactivemap/data/'+m+'-locations.json','utf8'));
     console.log(m+': ok');
   })"
   ```

### SVG rules for inlined icons

All icons in `LOCATION_ICONS` **must** follow these rules:

```
width="1em" height="1em"   — size follows CSS font-size on .loc-type-icon
fill="currentColor"        — colour follows CSS (gold in list, blue in drawer h3)
aria-hidden="true"         — decorative; screen readers skip it
viewBox="0 0 W H"          — use the source file's native viewBox
```

Strip all XML declarations, `<?xml …?>`, `<!DOCTYPE …>`, `<metadata>`,
`<defs>`, Inkscape/Sodipodi namespace nodes, `id` attributes, and `data-name`
attributes before inlining. Keep only the geometry elements.

**Cutout icons:** prefer `fill-rule="evenodd"` on a combined `<path>` (e.g.
`tent.svg`, `mountain-cave.svg`). Avoid `fill="#fff"` interior paths — they
break on non-white backgrounds.

**Colour source files** (`mountain-color.svg`, `wheat-color.svg`, etc.) use
hardcoded fills and live in `data/icons/` as references only; they are not
inlined directly.

---

## Section formats

The `format` field on a `sections[]` entry (and the formats used internally
by the shorthand presets) controls rendering. Space-separate multiple values,
just like HTML class names: `"format": "list italic"`.

`collapsed` is a separate boolean field — it is **not** a format value.

| format token | Behavior |
|--------------|----------|
| *(omitted)* | Normal label + paragraph text. |
| `list` | Each text array item is a `<li>` — forced list regardless of `- ` prefixes. |
| `links` | Each text array item is rendered as markup and displayed as a link-list row. Best used with `{{id}}` or `[label](url)` items. Falls back to plain text if no link token is present. |
| `italic` | Body text rendered in italics. |
| `muted` | Label and body text rendered at reduced opacity — good for subdued context. |
| `callout` | Highlighted box — draws attention to important notes or quest hooks. |

---

## Shorthand section presets

The named shorthand fields (`rumors`, `history`, `connections`) are equivalent
to `sections[]` entries with specific preset attributes. Authors can replicate
or customise them via `sections[]` when needed.

| Field | Equivalent `sections[]` entry |
|-------|-------------------------------|
| `rumors` | `{ "label": "Rumors", "format": "list italic", "icon": "gaming", "text": [...] }` |
| `history` | `{ "label": "History", "format": "muted", "collapsed": true, "text": [...] }` |
| `connections` | `{ "label": "See also", "format": "links", "text": [...] }` |

**Render order:** shorthand fields always render before custom `sections[]`
entries, and always after `known`. Specifically:

1. `desc` — "Description"
2. `known` — "What you know"
3. `rumors` — "Rumors"
4. `history` — "History"
5. `sections[]` — each in array order
6. `connections` — "See also"
7. `npcs` — "Persons of Note"

Each non-empty block is separated from the next by a dotted-gold `<hr>`.

---

## Markup syntax

Inline markup is supported in: `desc`, `known[]`, `rumors[]`,
`history[]`, `connections[]`, `sections[].text[]`, and `npcs[].note`.

It is **not** interpreted in: `name`, `npcs[].name`, `npcs[].role`,
`sections[].label`, `sections[].subtitle`, or `connections[].note` (if
using the object form — see `connections` note above).

### Token grammar

All `{{…}}` tokens share a consistent two-separator grammar:

| Separator | Meaning | Example |
|-----------|---------|---------|
| `:` | Separates the **namespace prefix** from the **id** | `npc:Brother Aldred`, `god:Beory`, `stoneford:7` |
| `\|` | Separates the **id** from optional **display text** | `{{7\|The Old Lantern House}}`, `{{npc:Brother Aldred\|Aldred}}` |

Both can appear together: `{{stoneford:standing-stone\|Stoneford}}` — namespace `stoneford`,
id `standing-stone`, display text `Stoneford`. The pipe and display text are always
optional; when omitted the renderer uses a default label (the location name, the NPC name,
or the god name).

The `[[Key]]` party token uses `|` for display text in the same way: `[[Jacques\|Brother Jacques]]`.

> **In Markdown table cells**, pipe must be escaped as `\|` to avoid breaking the column
> boundary. In JSON string values, write the pipe unescaped: `"{{7|The Old Lantern House}}"`.

---

### Party member references — `[[Key]]`

| Syntax | Renders as |
|--------|-----------|
| `[[Key]]` | Linked name — hover/tap shows portrait popover with name, subheading, and link |
| `[[Key\|display]]` | Link with custom display text (use for possessives, titles, etc.) |

Supported keys: `Dell`, `Frances`, `Vesper`, `Jacques`, `Aether`, `Theron`,
`Topher`, `Jasper`. Aliases (e.g. full names, `"Brother Jacques"`) are also supported — see
`data/party-data.json`. Unknown keys fall back to plain escaped text (brackets stripped).

The popover shows three lines:
- **Name** — `label` from `party-data.json`
- **Subheading** — `kind` field: race · class · subclass (e.g. `"Goliath Warlock · Archfey Patron"`)
- **Meta** — `meta` field: background · level (e.g. `"Background: Acolyte · Level 5"`) — displayed below the subheading on hover; not shown in the inline popover

Both `kind` and `meta` are scraped from `p.kind` and `p.meta` in `party.html` by `extract-party-data.py`.
Jasper's `kind` and `meta` are blank until a `p.kind` / `p.meta` is added to his card in `npcs.html` upstream.

### Location cross-references — `{{id}}`

| Syntax | Renders as |
|--------|-----------|
| `{{11}}` | Clickable link — scrolls to and opens location 11 on the **current map** |
| `{{11\|display}}` | Same, with custom display text |
| `{{my-slug\|display}}` | Same, using a human-readable slug instead of a number |
| `{{willip:11\|display}}` | Navigates to `map-willip.html#location-11` (cross-map; display required) |
| `{{willip:my-slug\|display}}` | Same, using a slug for the cross-map target |

The renderer looks up the location name by id or slug from the loaded data for same-map
references, so `display` is optional. For cross-map references, `display` is
required (the renderer has no access to the other map's data).

> **JS support required:** `{{id}}` tokens require the `#location-<id>` hash
> mechanism to be implemented in `map-interactive.js`. See *Deep linking* below.

### NPC references — `{{npc:Name}}`

| Syntax | Renders as |
|--------|-----------|
| `{{npc:Brother Aldred}}` | Hoverable link — shows a portrait popover on mouse-over/focus, links to their NPC page entry |
| `{{npc:Brother Aldred\|display}}` | Same, with custom display text (use for possessives, titles, etc.) |

The renderer looks up the NPC in `data/npcs-data.json` by name or alias. Portrait and
page link are drawn from the JSON entry. Names not in the data file still render as a
popover span (no link) using the auto-slugged portrait path `../npc/<slug>.jpg`.

The popover shows:
- **Name** — display name (or alias used in token)
- **Subheading** — `kind` field from `npcs-data.json` if present (currently blank for all NPCs —
  no `p.kind` field exists in `npcs.html`; add one upstream to populate it)

Use `{{npc:...}}` for first or significant mentions of a named NPC in prose (`desc`,
`known`, `history`, etc.). Do not tag every occurrence — once per section is enough.

### God references — `{{god:Name}}`

| Syntax | Renders as |
|--------|-----------|
| `{{god:Beory}}` | Hoverable link — shows a symbol popover (sky background, SVG symbol, domain line) on mouse-over/focus, links to the god's card on `gods.html` |
| `{{god:Beory\|display}}` | Same, with custom display text |

The renderer looks up the god in `data/gods-data.json` by name or alias. The symbol
image is derived as `../gods/<slug>.svg`; the domain line and page link come from the
JSON entry. `gods-data.json` is regenerated by `scripts/extract-gods-data.py` after
any update to `gods.html`.

Gods not in the data file still show the popover with the symbol (if the slug resolves)
but have no "View god →" link. The domain line is silently omitted — the popover
degrades gracefully.

**Ralishaz/Olidammara note:** Use `{{god:Ralishaz}}` in map data — not `{{god:Olidammara}}`
— when referring to Jacques' actual patron. See `UPSTREAM-INTEGRATION.md` → gods.html anchor
inventory for the full continuity note.

### Standard markdown links and images — `[label](url)` · `![alt](src)`

Processed at page load by `md-links.js` (loaded on every `map-*.html` page).

| Syntax | Renders as |
|--------|-----------|
| `[label](url)` | `<a href="url">label</a>` |
| `![alt](src)` | `<img src="src" alt="alt" class="md-inline-img" loading="lazy">` |
| `[![alt](src)](url)` | Linked image — image wrapped in `<a>` |

Links whose `href` starts with `http`, `https`, or `//` automatically get
`target="_blank" rel="noopener"`. Relative links open in the same tab.

Inline images are styled by `.md-inline-img` in `map-page.css`:
max 200 px wide, gold border, vertically centered with surrounding text.

### Inline text formatting

| Syntax | Renders as |
|--------|-----------|
| `**text**` | **Bold** |
| `*text*` | *Italic* |
| `__text__` | <u>Underline</u> (double underscore) |
| `~~text~~` | ~~Strikethrough~~ |
| `` `text` `` | `Monospace` (inline code/name span) |

### Block: unordered list

A string in a paragraph array that starts with `- ` (dash-space) is a list item.
Consecutive list-item strings are grouped into a single `<ul>`. A non-list string
breaks the group and starts a new paragraph.

```json
"known": [
  "The inn has three notable regulars:",
  "- Bertolf himself, who rarely leaves the bar",
  "- A hooded elf who arrives at midnight",
  "- A retired soldier named Dunn who nurses one ale all evening",
  "No one knows the elf's name."
]
```

The `rumors[]` field — and any section with `"format": "list"` — automatically
wraps every item in `<li>` without requiring `- ` prefixes.

### Block: fenced content block

A paragraph array may contain a **block object** instead of a string for
multiline or specially styled content — handout excerpts, verse, preformatted
text, parchment-style quotes, etc.

```json
"known": [
  "The Saltmark Exchange issued this note:",
  { "block": "handout", "lines": ["SMX-1147", "Debtor: Aldous Pren", "Due: 585 CY — OVERDUE"] },
  "Corvin Salterly witnessed it."
]
```

The block object has:
- `"block"` *(required)* — the block type key (see Block Types below)
- `"lines"` — array of strings, one per line *(preferred for authoring)*
- `"text"` — single string with `\n` line breaks *(accepted; use for short blocks)*

If both `lines` and `text` are present, `lines` takes precedence. Inline markup
(`**bold**`, `[[Key]]`, etc.) is **not** processed inside block content —
it is treated as literal/preformatted text.

**Block types:**

| `block` | Renders as | Notes |
|---------|-----------|-------|
| `mono` | Monospaced preformatted text (default) | Like `<pre>` |
| `handout` | Handout-style inset block | Mimics physical handouts from the campaign |
| `parchment` | Parchment/vellum excerpt styling | For in-world letters, notices |
| `paper` | Clean paper/printed look | For ledgers, official documents |
| `verse` | Centered italic lines | For songs, poems, prophecies |

> **Rendering status:** block objects are parsed and the type is recorded, but
> visual styling is **not yet implemented**. The renderer outputs a
> `<div class="block-{type}">` placeholder with the lines as `<pre>` content
> until full styles are added.

### Escaping

Prefix any markup token with `\` to suppress it: `\**` renders as `**`,
`\[[Key]]` renders as `[[Key]]` as plain text.

---

## `desc` — string vs. array

For backwards compatibility, `desc` may be a plain string or an array of strings.
Prefer a plain string for a single sentence/paragraph; use an array when multiple
paragraphs are needed.

`known`, `rumors`, `history`, and `connections` are always arrays.

---

## NPC portrait lookup

Portrait resolution follows this priority order:

1. **`images[]` present and non-empty** → rendered as a carousel (`.npc-carousel`
   modifier class). `portraitIndex` controls the starting slide (default 0).
   The carousel uses the same `renderImageBlock()` infrastructure as location images.
2. **`portrait` field present** → that path is used directly as a single `<img>`.
3. **Neither** → slug derived from name: name lowercased → apostrophes stripped →
   non-alphanumeric runs replaced with `-` → leading/trailing `-` trimmed →
   `../npc/<slug>.jpg`. If the image 404s it is silently hidden.

The `role` field, if present, is shown as a small pill badge to the right of
the NPC name.

---

## Deep linking — `#location-<id>`

> **Status: planned — not yet implemented in `map-interactive.js`.**

A URL hash of the form `#location-11` on any map page should:
1. After data loads and hotspots are built, read `window.location.hash`
2. Find the matching location by id
3. Call `scrollToHotspot(loc)` to pan the map to it
4. If the location `hasData`, call `openDrawer(loc, rect)` to open the drawer

The hash is also written to the URL (`history.replaceState`) when a user opens
a drawer manually, making the URL bookmarkable and shareable.

This mechanism is what `{{id}}` same-map cross-references navigate to, and
what cross-map `{{mapname:id\|display}}` links embed as the target hash.

---

## Example: fully populated entry

```json
{
  "id": 2,
  "name": "The Friar and the Cheetah",
  "type": "tavern",
  "coords": [933, 56, 1123, 82],
  "desc": "Far north end of the city, near the lake shore. The largest inn in Willip.",
  "known": [
    "Bertolf Herrmann keeps it. Prices run high — expect 5 sp/night for a private room.",
    "[[Jacques]] ran a brief betting operation here before his debts caught up with him."
  ],
  "rumors": [
    "The Baron hasn't attended the weekly quayside assembly in a fortnight.",
    "A locked room on the top floor is rented permanently by someone no one has seen."
  ],
  "history": [
    "Founded in 541 CY by Bertolf's grandfather, a mercenary who settled in Willip after the wars."
  ],
  "connections": [
    "{{17|Minotaur Lending}} — Hayden Duval holds debts connected to this inn.",
    "{{11|Castle Willip}} — the Baron's seat; relevant to the locked upstairs room."
  ],
  "sections": [
    {
      "label": "Rooms & Rates",
      "subtitle": "as of 587 CY",
      "text": [
        "Private rooms: 5 sp/night. Common bed: 1 sp/night.",
        "Hot bath available for 2 cp extra."
      ]
    }
  ],
  "npcs": [
    {
      "name": "Bertolf Herrmann",
      "role": "Innkeeper",
      "note": "Dwarf, 93. Quiet and efficient. Former Watch officer. Not easily impressed."
    }
  ],
  "gm": {
    "hidden": false,
    "notes": [
      "The locked room is rented by Evaine Rainecourt — see the Pagoda of Nerull.",
      "Bertolf suspects but won't say so unprompted."
    ],
    "status": "ready"
  }
}
```

---

## Versioning / backwards compatibility

### Field renames from the original format

The following fields were renamed during the format redesign. The renderer
accepts both old and new names during the migration period — old names are
translated on load, new names take precedence if both are present.

| Old name | New name | Notes |
|----------|----------|-------|
| `what_you_know` | `known` | Renders as "What you know" |
| `x1`, `y1`, `x2`, `y2` | `coords: [x1, y1, x2, y2]` | Flat fields → array |

### Array vs. string

`desc` accepts either a plain string or an array of strings (backwards
compatibility with the original format). All other text fields (`known`,
`rumors`, `history`, `connections`) are always arrays — a bare string is
treated as a single-entry array by the renderer.

### New optional fields

`rumors`, `history`, `connections`, `sections`, and `gm`/`dm` may be omitted
entirely from entries that don't need them. The renderer treats missing fields
as empty.

---

## Neighbor bands

Neighbor bands are configured in the **same JSON file** as the location data,
under a top-level `"neighbors"` key (alongside `"config"` and `"locations"`).
They render as clickable arrow tabs on the N / S / E / W (and corner) edges of
the map, letting players navigate to adjacent maps or open off-map locations.

```json
{
  "config": { ... },
  "neighbors": [
    { "dir": "n",  "label": "The Northern Marches", "href": "../maps.html#northern-marches" },
    { "dir": "w",  "label": "Brackenford",           "href": "map-brackenford.html" },
    { "dir": "ne", "label": "The Weeping Stones",    "action": "open-location", "locationId": 12, "edge": "corner" }
  ],
  "locations": [ ... ]
}
```

### Entry fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `dir` | string | ✓ | Compass direction: `"n"` `"s"` `"e"` `"w"` `"ne"` `"nw"` `"se"` `"sw"` |
| `label` | string | ✓ | Display name shown next to the arrow tab |
| `href` | string | if link | URL to navigate to (relative or absolute). Mutually exclusive with `action`. To deep-link directly to a location on the destination map, append `#location-<id>` — e.g. `"map-brackenveil.html#location-1"` navigates there and auto-opens that location's drawer. |
| `action` | string | if button | `"open-location"` — opens a location drawer instead of navigating. Requires `locationId`. |
| `locationId` | number | if `action` | The `id` of the location entry to open (must exist in this map's `locations` array). |
| `edge` | string | | `"corner"` — place tab in the diagonal corner cell (default for diagonal dirs). `"h"` — force into cardinal band same side as N or S. `"v"` — force into sideband same side as E or W. |
| `labelDir` | string | | `"h"` (horizontal, default) or `"v"` (stack label above/below arrow). |
| `labelSide` | string | | `"after"` (label after arrow in DOM order) or `"before"` (label before arrow in DOM order). Visual meaning depends on `labelDir`: for `"h"` (horizontal) `"after"` = right of arrow; for `"v"` (vertical) `"after"` = below arrow. Defaults are set per direction: N → `"before"`, S/E → `"after"`, W → `"before"`, NE/SE → `"after"`, NW/SW → `"before"`. |
| `type` | string | | Type icon to show alongside the label. Any value from the [type vocabulary](#type-vocabulary). Common: `"map"` for interactive maps, `"town"` for settlements. |
| `icon` | string | | Overrides `type` for the icon only (useful when you want a different icon than the type would imply). Same vocabulary as `type`. |

### Direction placement defaults

| `dir` | Default band | Default `labelSide` |
|-------|-------------|---------------------|
| `n`   | N band      | `before` (label above arrow — N uses vertical layout) |
| `s`   | S band      | `after` (label below arrow — S uses vertical layout) |
| `e`   | E band      | `after` |
| `w`   | W band      | `before` (label left of arrow) |
| `ne`  | NE corner (or N band if `edge:"h"`) | `after` |
| `nw`  | NW corner (or N band if `edge:"h"`) | `before` |
| `se`  | SE corner (or S band if `edge:"h"`) | `after` |
| `sw`  | SW corner (or S band if `edge:"h"`) | `before` |

### Multiple entries in one direction

If more than one entry shares the same resolved band slot, the band renders a
single **"More …"** summary tab on desktop that opens a dropdown list. On
mobile, the arrow-only tab opens a preview popover on first tap; a second tap
navigates.

### `open-location` action

Use this for locations that are geographically off the current map but whose
data lives in this map's JSON (e.g. a ruin visible at the map edge). The tab
opens that location's drawer without navigating away. The `locationId` must
match an `id` in `"locations"`.

---

## Adding a new map

1. Create `data/<mapname>-locations.json` using this schema.
2. Create `map-<mapname>.html` from the template; set `viewBox` to match the
   image's natural pixel dimensions; update `window.MAP_CONFIG.dataUrl`.
3. Add a re-patch note to `UPSTREAM-INTEGRATION.md` if any upstream file is
   modified.
4. Add the map link to `stoneford/maps.html`.
