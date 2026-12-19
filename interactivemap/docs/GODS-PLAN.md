# Gods Integration Plan

This document captures the design decisions and pending work for integrating
`stoneford/gods.html` into the interactive map system.

> **This plan is complete and superseded.** All remaining work is tracked in `REFERENCE-SYSTEM-PLAN.md`.  Use as a reference.

---

## Current state of `gods.html`

The file has two `<section>` elements with valid `id` attributes:
- `#oerth` — The Gods of Oerth
- `#forgotten` — Forgotten Gods and Other Entities

However, **every individual god card is collapsed onto a single line** with no
per-card `id` attributes. This means no per-god anchor targets exist and the
file is effectively unmaintainable in its current form.

---

## Step 1 — Beautify `gods.html` and add `id` attributes (upstream file change)

Reformat from single-line blobs to properly indented HTML, one `<article>` per
block. Add an `id` to each `<article>` using the slug convention below.

This is a **modification to an upstream file** — record it in UPSTREAM-INTEGRATION.md
under "Files that need re-patching after an upstream update."

### Proposed `id` slugs

| God | `id` | Section |
|-----|------|---------|
| Beory | `beory` | `#oerth` |
| Berei | `berei` | `#oerth` |
| Boccob | `boccob` | `#oerth` |
| Celestian | `celestian` | `#oerth` |
| St. Cuthbert | `cuthbert` | `#oerth` |
| Iuz | `iuz` | `#oerth` |
| Lydia | `lydia` | `#oerth` |
| Olidammara | `olidammara` | `#oerth` |
| Pholtus | `pholtus` | `#oerth` |
| Ralishaz | `ralishaz` | `#oerth` |
| Trithereon | `trithereon` | `#oerth` |
| Raven Queen | `raven-queen` | `#forgotten` |

Pattern (same as `npcs.html`):
```diff
-<article class="card entry god">
+<article class="card entry god" id="beory">
```

---

## Step 2 — `gods.html` anchor inventory for UPSTREAM-INTEGRATION.md

Once ids are added, add a `gods.html` section to UPSTREAM-INTEGRATION.md
cataloguing which anchors are used by which JSON files. Template:

```
## `gods.html` anchor inventory

Links use `[label](../gods.html#id)` — both in `connections[]` and sparingly
inline in prose where a god is first named significantly.
If a card is renamed or removed, update the corresponding JSON entries.

| Anchor | God | Used in |
|--------|-----|---------|
| `#beory` | Beory | morrowick-locations.json (id 2), stoneford-locations.json (id 7) |
| `#cuthbert` | St. Cuthbert | stoneford-locations.json (id 2), brackenford-locations.json (id 3) |
| `#iuz` | Iuz | gristmere-locations.json (id 18), morrowick-locations.json (id 20) |
| `#lydia` | Lydia | gristmere-locations.json (id 15) |
| `#olidammara` | Olidammara | — (see Ralishaz note below) |
| `#ralishaz` | Ralishaz | stoneford-locations.json (id 2) — inline only |
| `#raven-queen` | Raven Queen | stoneford-locations.json (id 7) |
```

---

## Step 3 — Map JSON inline links and `connections[]` entries

### Inline prose links (sparingly — first significant mention only)

| File | Location id | Field | Phrase to link | Target |
|------|-------------|-------|----------------|--------|
| `stoneford-locations.json` | 2 (Church of St. Cuthbert) | `desc` | "dedicated to St. Cuthbert" | `../gods.html#cuthbert` |
| `stoneford-locations.json` | 2 (Church of St. Cuthbert) | `known[]` | "*Ralishaz*" | `../gods.html#ralishaz` |
| `morrowick-locations.json` | 2 (Temple of Beory) | `desc` | "Beory, the Oerth Mother" | `../gods.html#beory` |
| `brackenford-locations.json` | 3 (Church of St. Cuthbert) | `desc` | "dedicated to St. Cuthbert" | `../gods.html#cuthbert` |
| `gristmere-locations.json` | 18 (Thistlemoor) | `known[]` | "agents of Iuz" | `../gods.html#iuz` — first mention only |

**Note on Ralishaz vs. Olidammara:**
Chronicle text and some existing JSON `known[]` entries describe Jacques as a
cleric of Olidammara. This is a continuity error — Jacques' god is Ralishaz.
**Do not correct this in the upstream chronicle or npcs.html files.** The correction
lives only in `interactivemap/` data:
- The Church of St. Cuthbert entry in `stoneford-locations.json` (id 2) `known[]`
  already contains the correct text: *"His divine power actually comes from Ralishaz."*
  Link **that** to `#ralishaz`, not `#olidammara`.
- Do not add `#olidammara` links anywhere in the map data.

### `connections[]` entries

| File | Location id | Entry to add |
|------|-------------|--------------|
| `stoneford-locations.json` | 2 (Church of St. Cuthbert) | `"[St. Cuthbert](../gods.html#cuthbert) — the god Jacques ostensibly serves."` |
| `morrowick-locations.json` | 2 (Temple of Beory) | `"[Beory, Heart of Oerth](../gods.html#beory) — the goddess Father Dumont serves."` |
| `brackenford-locations.json` | 3 (Church of St. Cuthbert) | `"[St. Cuthbert](../gods.html#cuthbert) — the god of this parish."` |
| `gristmere-locations.json` | 15 (Currin Farm) | `"[Lydia](../gods.html#lydia) — the goddess on Theron's tabard when he appeared here."` |
| `stoneford-locations.json` | 7 (Standing Stone) | `"[The Raven Queen](../gods.html#raven-queen) — Dell's Lady; the stone network may be connected to her interest in the Wardens."` |

---

## Step 4 — Future: god popover system

The NPC popover renders: portrait image + name + "View NPC →" link.
A parallel god popover would render: SVG symbol + name + domain line + "View →" link.

### Token design

Proposed markup token: `{{god:Name}}` and `{{god:Name|display}}`
(parallel to `{{npc:Name}}` and `{{npc:Name|display}}`)

### Engine additions needed in `map-interactive.js`

```js
// Symbol images — derived from slug automatically: ../gods/<slug>.svg
// Override table for exceptions (none expected currently):
const GOD_IMGS = {};  // e.g. { 'St. Cuthbert': 'cuthbert.svg' }

// Page links — parallel to NPC_HREFS:
const GOD_HREFS = {
  'Beory':        '../gods.html#beory',
  'Berei':        '../gods.html#berei',
  'Boccob':       '../gods.html#boccob',
  'Celestian':    '../gods.html#celestian',
  'St. Cuthbert': '../gods.html#cuthbert',
  'Iuz':          '../gods.html#iuz',
  'Lydia':        '../gods.html#lydia',
  'Olidammara':   '../gods.html#olidammara',
  'Pholtus':      '../gods.html#pholtus',
  'Ralishaz':     '../gods.html#ralishaz',
  'Trithereon':   '../gods.html#trithereon',
  'Raven Queen':  '../gods.html#raven-queen',
};
```

### Popover display

The popover would need a one-line domain string per god (e.g. "Nature, Earth, Fertility").
This could come from:
- **Option A:** A `data/gods-data.json` file with `{ "beory": { "domain": "Nature, Earth, Fertility" } }`
- **Option B:** A small inline lookup object in `map-interactive.js` (simpler, no extra fetch)
- **Option C:** Parse the `.kind` paragraph from `gods.html` at runtime (fragile, avoid)

**Recommendation:** Option B for now — inline object in `map-interactive.js`, promoted
to `gods-data.json` only when it needs to grow (portraits, longer descriptions, etc.).

### DATA-FORMAT.md addition needed

Add a `### God references — {{god:Name}}` section to the Markup Syntax table,
parallel to the existing `### NPC references — {{npc:Name}}` section.

---

## Execution order

1. [x] Beautify `gods.html` + add `id` attributes to all cards
2. [x] Add `gods.html` anchor inventory section to `UPSTREAM-INTEGRATION.md`
3. [x] Apply inline links and `connections[]` entries to map JSON files (Step 3 above)
4. [x] Committed as a single logical unit
5. [x] `{{god:Name}}` token + popover design absorbed into `REFERENCE-SYSTEM-PLAN.md` (Steps 1–3)
6. [x] `DATA-FORMAT.md` updated with `{{god:Name}}` syntax, token grammar, and alias support

> **This plan is complete and superseded.** All remaining work (extending
> `gods-data.json` with `aliases`/`href`, retiring `GOD_HREFS` from JS) is
> tracked in `REFERENCE-SYSTEM-PLAN.md`. This file is kept for historical
> reference only.
