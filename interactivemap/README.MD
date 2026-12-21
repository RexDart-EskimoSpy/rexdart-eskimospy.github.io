# Interactive Maps — Developer Guide

This folder contains all source files for the interactive map system used
across the Stoneford campaign site. It is entirely our addition and will
never conflict with upstream repo updates.

---

## Folder structure

```
interactivemap/
  map-*.html           — one HTML page per interactive map
  README.MD            — this file
  UPSTREAM-INTEGRATION.md — how to re-patch upstream files after a merge
  css/
    map-interactive.css  — shared map engine styles
    map-page.css         — page chrome (nav flyout, toolbar, flair)
  js/
    map-interactive.js   — shared map engine (icons, renderer, drawer, etc.)
    map-shell.js         — page header, nav ribbon, ALL_MAPS registry
    md-links.js          — inline markdown link/image resolver
  data/
    *-locations.json     — location data for each map (source of truth)
    gods-data.json       — generated: god slugs, names, hrefs (run extract-gods-data.py)
    npcs-data.json       — generated: NPC ids, names, hrefs, portraits (run extract-npcs-data.py)
    party-data.json      — generated: party keys, labels, portraits, hrefs (run extract-party-data.py)
    location-index.json  — generated: cross-map slug/id index (run extract-location-index.py)
  images/
    *.png / *.jpg / *.svg  — image assets used directly by map pages
  scripts/
    extract-bmp-coords.py   — cartography tool: reads a colour-overlay BMP and
                              prints hotspot bounding boxes to paste into a
                              locations JSON as "coords" arrays. Takes a BMP
                              file path as a CLI argument. No output file.
    extract-gods-data.py    — generated: gods.html → data/gods-data.json
    extract-npcs-data.py    — generated: npcs.html → data/npcs-data.json
    extract-party-data.py   — generated: party.html → data/party-data.json
    extract-location-index.py        — generated: data/*-locations.json → data/location-index.json
    extract-locations-page-data.py   — generated: locations.html → data/locations-page-data.json
    npc_utils.py            — shared helper module used by the extract scripts
                           (all Python; not served by GitHub Pages)
  docs/
    DATA-FORMAT.md       — JSON schema reference and type vocabulary
    NEW-MAP-GUIDE.md     — step-by-step guide for adding a new map
    CAROUSEL-PLAN.md     — image carousel implementation notes
    GODS-PLAN.md         — gods data integration notes
    NEIGHBOR-BANDS-PLAN.md — neighbour-band feature notes
    REFERENCE-SYSTEM-PLAN.md — reference/linking system notes
```

> There is no "maps" folder currently (html files displaying maps currently resides in the root of the `interactivemap/` folder) to try and mimic the organization of the forked project of html pages.

---

## Key references

| Task | File |
|------|------|
| Add or change a location type icon | `docs/DATA-FORMAT.md` → § Type vocabulary |
| Add a new map | `docs/NEW-MAP-GUIDE.md` |
| Re-patch upstream files after a merge | `UPSTREAM-INTEGRATION.md` |
| Regenerate gods / NPC / party data | `scripts/extract-gods-data.py` etc. |
| Extract hotspot coords from a map BMP | `scripts/extract-bmp-coords.py` |
| Running design notes | `plans/PLAN.md` (project root) |

---

## Relationship to the upstream project

The
`interactivemap/` folder is entirely new addition to the original project. Three upstream files in the root, which _may_ be a named folder called `stoneford/` in a working copy of the fork,
(`maps.html`, `party.html`, `npcs.html`) have been lightly modified and
must be re-patched after any upstream merge — see `UPSTREAM-INTEGRATION.md`.
