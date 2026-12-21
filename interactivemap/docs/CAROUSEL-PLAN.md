# Image Carousel — Implementation Plan ✓ COMPLETE

Add multi-image carousel support to the drawer, driven by a new `images[]`
array field in the location JSON. The existing `image` (singular) field
continues to work unchanged — `images[]` takes precedence when present.

---

## Schema (DATA-FORMAT.md addition)

```jsonc
// Optional. When present, overrides the singular "image" field.
// Renders as a carousel at the top of the drawer.
"images": [
  { "src": "../locations/crooked-oar.jpg", "caption": "The Crooked Oar Inn" },
  { "src": "../scenes/part-3-1.jpg",       "caption": "Vesper watches hooded figures in the fog" }
]
```

Each item: `src` (required), `caption` (optional). Same path rules as `image`.

**Entries already using `images[]`:**

| Entry | File |
|-------|------|
| Crooked Oar Inn (id 1) | `brackenford-locations.json` |
| Church of St. Cuthbert (id 3) | `brackenford-locations.json` |
| The Flannish Mound (id 5) | `brackenford-locations.json` |
| The Plowing Rooster (id 4) | `gristmere-locations.json` |
| Bailiff's Office (id 5) | `gristmere-locations.json` |
| The Weighing House (id 6) | `gristmere-locations.json` |
| Currin Farm (id 15) | `gristmere-locations.json` |
| Road to Briarhollow Knolls (id 17) | `gristmere-locations.json` |
| Thistlemoor Forest (id 18) | `gristmere-locations.json` |
| The Prestigious Friend (id 22) | `gristmere-locations.json` |

---

## Files changed ✓

| File | Change |
|------|--------|
| `map-interactive.js` | `renderImageBlock()` helper, `carouselStep/GoTo` functions, prev/next/dot click delegation, horizontal swipe via pointer events |
| `map-interactive.css` | Carousel layout, gold border frame, hover-reveal chevrons, touch-action, gold active dot |
| `DATA-FORMAT.md` | `images[]` field documented |

---

## JS changes (`map-interactive.js`)

In `openDrawer()`, find where the top `image` block is rendered. Replace
that block with a helper `renderImageBlock(loc)` that:

1. Picks the source: `const imgs = loc.images || (loc.image ? [loc.image] : []);`
2. If `imgs.length === 0` → returns `''`
3. If `imgs.length === 1` → returns carousel HTML **without** chevrons or dot indicators (same container, no chrome)
4. If `imgs.length > 1` → returns carousel HTML with prev/next buttons and dot indicators:

```html
<div class="drawer-carousel" data-count="2" data-current="0">
  <div class="drawer-carousel-track">
    <figure class="drawer-carousel-slide">
      <img src="..." alt="..." loading="lazy">
      <figcaption>...</figcaption>
    </figure>
    <figure class="drawer-carousel-slide">...</figure>
  </div>
  <button class="carousel-prev" aria-label="Previous image">&#8249;</button>
  <button class="carousel-next" aria-label="Next image">&#8250;</button>
  <div class="carousel-dots">
    <span class="carousel-dot active" data-index="0"></span>
    <span class="carousel-dot" data-index="1"></span>
  </div>
</div>
```

Wire carousel clicks via event delegation in the existing drawer
`click` handler (already uses `e.target.closest()`):

```js
// Carousel prev/next
if (e.target.closest('.carousel-prev')) { carouselStep(-1, e.target.closest('.drawer-carousel')); return; }
if (e.target.closest('.carousel-next')) { carouselStep(+1, e.target.closest('.drawer-carousel')); return; }
if (e.target.closest('.carousel-dot'))  { carouselGoTo(+e.target.dataset.index, e.target.closest('.drawer-carousel')); return; }
```

```js
function carouselStep(dir, el) {
  const count   = +el.dataset.count;
  const current = +el.dataset.current;
  carouselGoTo((current + dir + count) % count, el);
}
function carouselGoTo(idx, el) {
  el.dataset.current = idx;
  el.querySelector('.drawer-carousel-track').style.transform = `translateX(-${idx * 100}%)`;
  el.querySelectorAll('.carousel-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
}
```

---

## CSS changes (`map-interactive.css`)

```css
/* Carousel container */
.drawer-carousel {
  position: relative;
  overflow: hidden;
  width: 100%;
  background: #000;
}

/* Sliding track — one flex row of slides, each 100% wide */
.drawer-carousel-track {
  display: flex;
  transition: transform 0.3s ease;
  will-change: transform;
}

.drawer-carousel-slide {
  flex: 0 0 100%;
  margin: 0;
}

.drawer-carousel-slide img {
  width: 100%;
  display: block;
  max-height: 260px;
  object-fit: cover;
}

.drawer-carousel-slide figcaption {
  /* reuse existing .drawer-img-caption styles */
}

/* Prev / next buttons */
.carousel-prev,
.carousel-next {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(0,0,0,0.45);
  color: #fff;
  border: none;
  font-size: 1.6rem;
  line-height: 1;
  padding: 4px 10px;
  cursor: pointer;
  z-index: 2;
  border-radius: 3px;
}
.carousel-prev { left: 6px; }
.carousel-next { right: 6px; }

/* Dot indicators */
.carousel-dots {
  position: absolute;
  bottom: 6px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 5px;
  z-index: 2;
}
.carousel-dot {
  width: 7px; height: 7px;
  border-radius: 50%;
  background: rgba(255,255,255,0.5);
  cursor: pointer;
}
.carousel-dot.active {
  background: #fff;
}
```

---

## Notes

- No swipe gesture in v1 — prev/next buttons only. Swipe can be added later.
- Carousel resets to slide 0 each time the drawer opens (acceptable for v1).
- `images[]` already present in three Brackenford entries — test there first.
- After implementing, update `DATA-FORMAT.md` to document `images[]`.

---

---

# Lightbox — Click to View Full Image

Clicking any drawer image (single or carousel slide) opens a full-screen
lightbox overlay showing the image at its natural size with a caption.
Works identically for single-image entries and each slide of a carousel.

An **expand button** (four-corner square icon) sits in the top-right corner
of every image. It is the **primary affordance on mobile** (always visible)
and a **secondary affordance on desktop** (hover-reveal alongside the
carousel chevrons, since the cursor change is enough of a hint there).

---

## Behaviour

| Trigger | Action |
|---------|--------|
| Click `.drawer-image` (desktop) | Open lightbox |
| Click `.expand-btn` on any image (mobile + desktop) | Open lightbox |
| Click any `.drawer-carousel-slide img` (desktop) | Open lightbox at current slide |
| Click backdrop / `×` button / `Escape` key | Close lightbox |
| `←` / `→` arrow keys while lightbox open | Prev / next (carousel only; no-op for single image) |

The lightbox does **not** advance the carousel — it is purely a viewer.
Keyboard left/right inside the lightbox advances the lightbox view but
does not update the carousel's `data-current` or dot state.

---

## Expand button icon

Four L-shaped corners drawn as inline SVG — consistent across all platforms:

```html
<button class="expand-btn" aria-label="View full image" tabindex="-1">
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none"
       stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
       aria-hidden="true">
    <path d="M1 5V1h4"/>
    <path d="M11 1h4v4"/>
    <path d="M15 11v4h-4"/>
    <path d="M5 15H1v-4"/>
  </svg>
</button>
```

`tabindex="-1"` because the whole image is already the primary click target on
desktop; the button is purely a touch affordance. Screen readers reach the
lightbox via the image itself or the button's `aria-label`.

---

## HTML (injected once into `<body>` on first use)

```html
<div id="map-lightbox" role="dialog" aria-modal="true" aria-label="Full image" hidden>
  <button class="lightbox-close" aria-label="Close">&#10005;</button>
  <figure class="lightbox-figure">
    <img class="lightbox-img" src="" alt="">
    <figcaption class="lightbox-caption"></figcaption>
  </figure>
</div>
```

Create once via `ensureLightbox()` and cache the element, mirroring the
existing `ensurePopover()` pattern.

---

## JS changes (`map-interactive.js`)

### 1. `ensureLightbox()` — create the DOM node once

```js
let lightboxEl = null;
let lightboxSrcs = [];   // current image list (1 or many)
let lightboxIdx = 0;     // which one is showing

function ensureLightbox() {
  if (lightboxEl) return;
  lightboxEl = document.createElement('div');
  lightboxEl.id = 'map-lightbox';
  lightboxEl.setAttribute('role', 'dialog');
  lightboxEl.setAttribute('aria-modal', 'true');
  lightboxEl.setAttribute('aria-label', 'Full image');
  lightboxEl.hidden = true;
  lightboxEl.innerHTML =
    '<button class="lightbox-close" aria-label="Close">&#10005;</button>' +
    '<figure class="lightbox-figure">' +
      '<img class="lightbox-img" src="" alt="">' +
      '<figcaption class="lightbox-caption"></figcaption>' +
    '</figure>';
  document.body.appendChild(lightboxEl);

  // Close on backdrop click (not on figure click)
  lightboxEl.addEventListener('click', e => {
    if (!e.target.closest('.lightbox-figure') || e.target.closest('.lightbox-close')) {
      closeLightbox();
    }
  });
}
```

### 2. `openLightbox(srcs, idx)` — show the overlay

```js
function openLightbox(srcs, idx) {
  ensureLightbox();
  lightboxSrcs = srcs;
  lightboxIdx  = idx;
  lightboxShow(idx);
  lightboxEl.hidden = false;
  document.body.classList.add('lightbox-open');
  lightboxEl.querySelector('.lightbox-close').focus();
}

function lightboxShow(idx) {
  const item = lightboxSrcs[idx];
  const src     = typeof item === 'string' ? item : item.src;
  const caption = typeof item === 'string' ? '' : (item.caption || '');
  lightboxEl.querySelector('.lightbox-img').src = src;
  lightboxEl.querySelector('.lightbox-img').alt = caption;
  lightboxEl.querySelector('.lightbox-caption').textContent = caption;
  lightboxEl.querySelector('.lightbox-caption').hidden = !caption;
}
```

### 3. `closeLightbox()`

```js
function closeLightbox() {
  if (!lightboxEl) return;
  lightboxEl.hidden = true;
  document.body.classList.remove('lightbox-open');
}
```

### 4. Keyboard handler (add once alongside other global key listeners)

```js
document.addEventListener('keydown', e => {
  if (!lightboxEl || lightboxEl.hidden) return;
  if (e.key === 'Escape') { closeLightbox(); return; }
  if (e.key === 'ArrowLeft'  && lightboxSrcs.length > 1) {
    lightboxIdx = (lightboxIdx - 1 + lightboxSrcs.length) % lightboxSrcs.length;
    lightboxShow(lightboxIdx);
  }
  if (e.key === 'ArrowRight' && lightboxSrcs.length > 1) {
    lightboxIdx = (lightboxIdx + 1) % lightboxSrcs.length;
    lightboxShow(lightboxIdx);
  }
});
```

### 5. Click delegation — add to the existing `drawerBody` click handler

The `.expand-btn` guard comes first; image-click comes second. A tap on the
button on mobile is caught by the button guard and never bubbles to the image.

```js
// Lightbox — expand button (primary affordance on mobile, secondary on desktop)
if (e.target.closest('.expand-btn')) {
  const wrap = e.target.closest('.drawer-image-wrap, .drawer-carousel-slide');
  const carousel = e.target.closest('.drawer-carousel');
  const idx = carousel ? +carousel.dataset.current : 0;
  const imgs = currentLoc.images || (currentLoc.image ? [currentLoc.image] : []);
  openLightbox(imgs, idx);
  return;
}
// Lightbox — click directly on the image (desktop; cursor: zoom-in signals this)
if (e.target.closest('.drawer-image') || e.target.closest('.drawer-carousel-slide img')) {
  const carousel = e.target.closest('.drawer-carousel');
  const idx = carousel ? +carousel.dataset.current : 0;
  const imgs = currentLoc.images || (currentLoc.image ? [currentLoc.image] : []);
  openLightbox(imgs, idx);
  return;
}
```

> **`currentLoc`** — store the active location when `openDrawer` is called:
> add `currentLoc = loc;` near the top of `openDrawer()`.

### 6. Add expand button + `data-lightbox` in `renderImageBlock`

The expand button is injected as a sibling of the `<img>` inside a
`position: relative` wrapper, so it can be pinned with `position: absolute`.

**Single image (and carousel slide)** — both paths now share the same `imgs.map()` loop inside `renderImageBlock`. The `drawer-image-wrap` path has been removed; a single-entry array uses the carousel container with chevrons and dots gated behind `imgs.length > 1`:

```js
const capHtml = img.caption ? `<figcaption class="drawer-image-caption">${esc(img.caption)}</figcaption>` : '';
const expandBtn =
  `<button class="expand-btn" aria-label="View full image" tabindex="-1">` +
  `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">` +
  `<path d="M1 5V1h4"/><path d="M11 1h4v4"/><path d="M15 11v4h-4"/><path d="M5 15H1v-4"/>` +
  `</svg></button>`;
return `<figure class="drawer-carousel-slide">` +
  `<img data-lightbox src="${esc(img.src)}" alt="${esc(img.caption || loc.name)}" loading="lazy">` +
  expandBtn + capHtml + `</figure>`;
```

---

## CSS changes (`map-interactive.css`)

```css
/* ---- Expand button (lightbox trigger) ---------------------------------- */

/* Single image wrap needs relative positioning for the button */
.drawer-image-wrap { position: relative; }

/* Carousel slide already has position relative via its parent */

.expand-btn {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3;                /* above carousel chevrons (z-index: 2) */
  transition: opacity 0.2s ease, background 0.15s ease;
}
.expand-btn:hover { background: rgba(0, 0, 0, 0.8); }

/* Desktop: hide until hover (cursor zoom-in is enough of a hint) */
@media (min-width: 900px) {
  .expand-btn { opacity: 0; }
  .drawer-image-wrap:hover .expand-btn,
  .drawer-carousel:hover    .expand-btn { opacity: 1; }
}

/* Mobile: always visible — hover never fires on touch */
@media (max-width: 899px) {
  .expand-btn { opacity: 1; }
}

/* Zoom-in cursor on clickable images (desktop) */
@media (min-width: 900px) {
  img[data-lightbox] { cursor: zoom-in; }
}

/* ---- Lightbox ---------------------------------------------------------- */
#map-lightbox {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.88);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: zoom-out;
}
#map-lightbox[hidden] { display: none; }

.lightbox-figure {
  position: relative;
  margin: 0;
  max-width: 92vw;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: default; /* don't inherit zoom-out from backdrop */
}

.lightbox-img {
  display: block;
  max-width: 92vw;
  max-height: 80vh;
  object-fit: contain;
  border: 3px double var(--gold);
  border-radius: 4px;
}

.lightbox-caption {
  margin: 8px 0 0;
  font-size: 13px;
  font-style: italic;
  color: rgba(255, 255, 255, 0.75);
  text-align: center;
}

.lightbox-close {
  position: absolute;
  top: -16px;
  right: -16px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  z-index: 1;
}
.lightbox-close:hover { background: rgba(0, 0, 0, 0.9); }

/* Prevent body scroll while lightbox is open */
body.lightbox-open { overflow: hidden; }
```

---

## Files to change

| File | Change |
|------|--------|
| `map-interactive.js` | `ensureLightbox`, `openLightbox`, `lightboxShow`, `closeLightbox`; `currentLoc` variable; click delegation in `drawerBody`; keyboard handler; `renderImageBlock` updated with expand button + `data-lightbox` |
| `map-interactive.css` | `.expand-btn` with mobile-always / desktop-hover rules; `#map-lightbox`, `.lightbox-*`; `body.lightbox-open` |

---

## Notes

- **Mobile gets a persistent button; desktop gets cursor + hover-reveal button.**
  This matches the existing pattern — carousel chevrons already use the same
  `opacity: 0` / `:hover` reveal on desktop.
- The expand button uses `z-index: 3` (one above the carousel prev/next at
  `z-index: 2`) so it is never obscured by a chevron.
- `tabindex="-1"` on `.expand-btn` keeps keyboard focus on the image itself
  on desktop; the button becomes tab-reachable on touch keyboards automatically
  because focus management is different on mobile.
- Keyboard left/right only works when `lightboxSrcs.length > 1`; for single
  images the arrows are silently ignored.
- `body.lightbox-open { overflow: hidden }` prevents the page from scrolling
  behind the overlay on mobile.
- The `×` close button is positioned at the top-right corner of the image
  frame (not the viewport corner) so it always stays near the image regardless
  of screen size.

---

# Image Anchor Property ✓ COMPLETE (session 14)

Each image entry in `images[]` (and the singular `image` field) accepts an optional
`anchor` field that maps to CSS `object-position` on the rendered `<img>`. This lets
images be anchored to an edge or corner so the subject stays in frame when the drawer
is resized or viewed on mobile.

## Schema

```jsonc
"images": [
  { "src": "...", "caption": "...", "anchor": "top-left" },
  { "src": "...", "caption": "..." }   // omit → defaults to "center"
]
```

## Allowed values

| Value | CSS `object-position` |
|-------|-----------------------|
| `center` | `center center` (default, same as omitting) |
| `left` | `left center` |
| `right` | `right center` |
| `top` | `center top` |
| `bottom` | `center bottom` |
| `top-left` | `left top` |
| `top-right` | `right top` |
| `bottom-left` | `left bottom` |
| `bottom-right` | `right bottom` |
| `[x, y]` | *(reserved, not yet implemented)* — falls back to `center center` |

## JS implementation (`renderImageBlock`)

- `ANCHOR_POS` lookup object maps the string values above to CSS.
- `anchorStyle(item)` returns the inline style string; array values and
  unknown/missing values fall back to `center center`.
- Each `<img>` in a slide gets `style="object-position:…"` set at render time.

## Anchor debug widget

A `<details class="anchor-debug">` element is inserted immediately below the carousel,
before the Description section. Collapsed by default; summary reads **"Debug: Image Anchor"**.

- Each slide gets a row: filename, `<select>` with all anchor values (pre-selected to
  the current JSON value), and a copy button (Carbon copy icon, tertiary style).
- **Clicking a row** jumps the carousel to that slide.
- **Changing a select** also jumps to that slide, then applies the new `object-position`
  live on the `<img>`.
- **Active row** is highlighted (faint crimson tint) and kept in sync by `carouselGoTo()`,
  which also drives the existing dot indicators.
- The copy button writes a JSON snippet `{ _file, _location, src, caption, anchor }` to
  the clipboard (with `execCommand` fallback for `file://`). A "Copied!" tooltip appears
  left of the cursor via `showTooltip(..., true)`.
- Enabled globally per-map via `"anchor_debug": true` in the `config` block of the
  map's JSON file (e.g. `gristmere-locations.json`). Defaults off.

