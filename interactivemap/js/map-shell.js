/* ==========================================================================
   map-shell.js
   Builds the full page chrome for every map-*.html stub.

   Each stub defines window.MAP_CONFIG before loading this script:

     window.MAP_CONFIG = {
       name:    'Stoneford',                       // display name (title + labels)
       imgSrc:  '../maps/stoneford.jpg',            // path to map image
       imgW:    1055,                               // natural image width  (px)
       imgH:    1491,                               // natural image height (px)
       dataUrl: 'data/stoneford-locations.json',   // locations data
     };

   Neighbor bands are configured in the JSON file under a top-level "neighbors"
   key — see DATA-FORMAT.md for the full schema.
   map-interactive.js calls window.buildNeighborBands() after the fetch resolves.

   This script runs synchronously so the DOM is fully built before the
   deferred map-interactive.js and md-links.js scripts execute.
   ========================================================================== */

/* --------------------------------------------------------------------------
   ALL_MAPS — registry of every map on the site.
   Drives the header ribbon dropdown picker on all interactive map pages.

   interactive: true  → links to map-<file>.html in this folder; shows folding-map icon
   interactive: false → links to ../maps.html#<anchor>; icon slot left empty

   When converting a static map to interactive:
     1. Set interactive: true
     2. Change href from '../maps.html#anchor' to 'map-<name>.html'
   See NEW-MAP-GUIDE.md Step 4b for the full procedure.
   -------------------------------------------------------------------------- */
const ALL_MAPS = [
  /* ---- Map Atlas (overview of all maps) ---- */
  { name: 'Atlas',           href: 'map-atlas.html',       interactive: 'atlas' },
  { name: "separator" },
  /* ---- Interactive maps (full location data) ---- */
  { name: 'Stoneford',       href: 'map-stoneford.html',   interactive: 'village'  },
  { name: 'Brackenford',     href: 'map-brackenford.html', interactive: 'village'  },
  { name: 'Morrowick',       href: 'map-morrowick.html',   interactive: 'town'  },
  { name: 'Gristmere',       href: 'map-gristmere.html',   interactive: 'town'  },
  { name: 'Willip',          href: 'map-willip.html',      interactive: 'city'  },
  /* ---- stub: page exists, location data not yet added ---- */
  { name: "separator" },
  { name: 'Brackenveil', href: 'map-brackenveil.html',          interactive: 'stub' },
  { name: 'Northern Reaches',                href: 'map-gristmere-north.html',      interactive: true  },
  { name: 'Eastern Furyondy',    href: 'map-eastern-furyondy.html',    interactive: true  },
  { name: 'The Northern Marches', href: 'map-northern-marches.html',   interactive: true  },
  /* ---- Static maps only (link to maps.html anchor) ---- */
  { name: 'The Road of the Wardens',                    href: '../maps.html#progress',         interactive: false },
  { name: "The Seekers' Map",                           href: '../maps.html#crypt-map',         interactive: false },
];

(function () {
  const { name, imgSrc, imgW, imgH } = window.MAP_CONFIG;
  const slug     = imgSrc.replace(/^.*\//, '').replace(/\.[^.]+$/, ''); // e.g. "stoneford"
  const filename = 'map-' + slug + '.html'; // e.g. "map-stoneford.html"

  /* ---- <head> additions -------------------------------------------------- */
  document.title = name + ' \u2013 Interactive Map - The Wardens of Stoneford';

  /* ---- Reusable SVG snippets --------------------------------------------- */

  /* Neighbor-bands arrow — source: icons/arrow-head.svg (stripped of metadata).
     Tip points west (left) at 0°. Rotated per direction via DIR_BEARING + 90.
     See NEIGHBOR-BANDS-PLAN.md § Arrow icon for the rotation table. */
  const SVG_NEIGHBOR_ARROW =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 485.213 485.212" width="1em" height="1em" fill="currentColor" aria-hidden="true">' +
      '<path d="M0.001,242.606L485.212,0L363.909,242.606l121.303,242.606L0.001,242.606z"/>' +
    '</svg>';

  /* Clockwise compass bearing from north, used to rotate SVG_NEIGHBOR_ARROW.
     Icon points west natively, so final rotation = DIR_BEARING[dir] + 90. */
  const DIR_BEARING = { n: 0, ne: 45, e: 90, se: 135, s: 180, sw: 225, w: 270, nw: 315 };

  /* Human-readable direction labels for popover "To the …" headings. */
  const DIR_LABEL = {
    n: 'To the North', ne: 'To the Northeast', e: 'To the East',
    se: 'To the Southeast', s: 'To the South', sw: 'To the Southwest',
    w: 'To the West', nw: 'To the Northwest',
  };

  /* Folding-map icon — same path as art/icon-maps.svg but stroke="currentColor"
     so it inherits color from CSS (gold in the picker panel). */
  const SVG_MAP_ICON =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14"/>' +
    '</svg>';

    /* City/town/village icon */
  const SVG_CITY_ICON = 
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 11 11" width="1em" height="1em" fill="currentColor" aria-hidden="true">' +
  '<path d="M2.777,2.3.3,5.6a.272.272,0,0,0-.05.15A.25.25,0,0,0,.5,6H1V9.745A.255.255,0,0,0,1.255,10h2.49A.255.255,0,0,0,4,9.745H4V5.467A.253.253,0,0,1,4.064,5.3L5,4.5,3.2,2.316A.255.255,0,0,0,2.777,2.3ZM3,7H2V6H3ZM9.75,3h-.5A.25.25,0,0,0,9,3.25V5.2L7.658,4.126a.253.253,0,0,0-.316,0L5.1,5.926a.253.253,0,0,0-.095.2V9.747A.253.253,0,0,0,5.253,10H6.747A.253.253,0,0,0,7,9.747H7V8H8V9.747A.253.253,0,0,0,8.253,10H9.747A.253.253,0,0,0,10,9.747h0V3.25A.25.25,0,0,0,9.75,3ZM7,7H6V6H7ZM9,7H8V6H9Z"/>' +
  '</svg>';

  /* Atlas icon — 2×2 grid of map tiles, same stroke style as other icons. */
  const SVG_ATLAS_ICON =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="2"  y="2"  width="9" height="9" rx="1"/>' +
      '<rect x="13" y="2"  width="9" height="9" rx="1"/>' +
      '<rect x="2"  y="13" width="9" height="9" rx="1"/>' +
      '<rect x="13" y="13" width="9" height="9" rx="1"/>' +
    '</svg>';

  /* Down-chevron — derived from the carousel arrow family (map-interactive.js).
     Same viewBox/stroke attributes; rotated 90° from the right-arrow version. */
  const SVG_CHEVRON_DOWN =
    '<svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="2,5 8,11 14,5"/>' +
    '</svg>';

  const SVG_HAMBURGER =
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">' +
      '<line x1="2" y1="4" x2="14" y2="4"/>' +
      '<line x1="2" y1="8" x2="14" y2="8"/>' +
      '<line x1="2" y1="12" x2="14" y2="12"/>' +
    '</svg>';

  const SVG_CLOSE_X =
    '<svg class="mobile-nav-close-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
      '<rect x="7" y="1" width="2" height="14" rx="1" transform="rotate(45 8 8)"/>' +
      '<rect x="1" y="7" width="14" height="2" rx="1" transform="rotate(45 8 8)"/>' +
    '</svg>';

  const SVG_LOCATIONS = 
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M9 5a3 3 0 0 1 6 0"/>' +
      '<path d="M7 8h10l-1 11H8z"/>' +
      '<path d="M6 21h12"/>' +
      '<path d="M12 11c2 2 2 5 0 5s-2-3 0-5z"/>' +
    '</svg>'

  const FOOTER_PARAGRAPH =
  '<p>The Wardens of Stoneford is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. \u00a9Wizards of the Coast LLC.</p>';

  const NAV_LINKS =
    '<a href="../index.html">Great Hall</a>' +
    '<a href="../chronicle.html">The Chronicle</a>' +
    '<a href="../party.html">The Party</a>' +
    '<a href="../npcs.html">Persons of Note</a>' +
    '<a href="../locations.html">Locations</a>' +
    '<a href="../maps.html" aria-current="page">Map Room</a>' +
    '<a href="../handouts.html">Handouts</a>' +
    '<a href="../lore.html">World Lore</a>' +
    '<a href="../gods.html">The Gods</a>' + 
    '<div class="rights">' + FOOTER_PARAGRAPH + '</div>';

  
  /* ---- Nav icon stylesheet -----------------------------------------------
     css/nav-icons.css is the single source of truth for nav icon paths.
     Inject it as a <link> so the browser resolves URLs relative to the HTML
     file (always in interactivemap/), making ../art/ the correct path.
     Do not duplicate icon rules in map-page.css or any inline <style> block.
     ---------------------------------------------------------------------- */
  (function () {
    var l = document.createElement('link');
    l.rel  = 'stylesheet';
    l.href = 'css/nav-icons.css';
    document.head.appendChild(l);
  })();

  /* ---- Map-picker: build entry list HTML --------------------------------- */
  /* Separators:
     - After the Atlas entry (between atlas and the interactive maps)
     - Before the first non-true entry (between interactive maps and static/stub maps) */
  var prevWasAtlas = false;
  var hitNonTrue   = false;
  const pickerEntries = ALL_MAPS.map(function (m) {
    if (m.name === "separator" || m.name === "sep") //If a separator, return here
    {
      return '<hr class="map-picker-sep" role="separator">'; 
    }

    const isCurrent = m.href === filename || m.href === './' + filename;
    const iconSlot = m.interactive === 'atlas'
      ? '<span class="map-picker-icon" aria-hidden="true">' + SVG_ATLAS_ICON + '</span>'
      : m.interactive === 'city' || m.interactive === 'town' || m.interactive === 'village'
        ? '<span class="map-picker-icon" aria-hidden="true">' + SVG_CITY_ICON + '</span>'
        : m.interactive
          ? '<span class="map-picker-icon" aria-hidden="true">' + SVG_MAP_ICON + '</span>'
          : '<span class="map-picker-icon map-picker-icon--empty" aria-hidden="true"></span>';
    // var sep = '';  //Remove logic checks for separator, just use "name": "separator" in the object
    /* if (prevWasAtlas) {
      sep = '<hr class="map-picker-sep" role="separator">';
    } else if (!hitNonTrue && m.interactive !== true && m.interactive !== 'atlas') {
      hitNonTrue = true;
      sep = '<hr class="map-picker-sep" role="separator">';
    }
    prevWasAtlas = (m.interactive === 'atlas');*/
    return '<a href="' + m.href + '" class="map-picker-entry"' +
      (isCurrent ? ' aria-current="page"' : '') + '>' +
      iconSlot +
      '<span class="map-picker-name">' + m.name + '</span>' +
    '</a>';


  }).join('');

  /* ---- <header> ---------------------------------------------------------- */
  /* NOTE: The map-picker button is a direct child of <header>, NOT inside <p>.
     The crimson <p> ribbon uses clip-path which clips all painted descendants —
     a <button> inside it would be clipped and its click area unreliable.
     Instead we place the button outside <p> and use CSS to position it inline
     visually (see #map-picker-btn in map-page.css). */
  const header = document.createElement('header');
  header.innerHTML =
    '<h1>The Wardens of Stoneford</h1>' +
    /*'<div class="map-toolbar">' +*/
      '<div class="map-zoom-controls" role="group" aria-label="Zoom">' +
        '<button id="btn-zoom-out" class="map-toolbar-btn" aria-label="Zoom out">' +
          '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="8" x2="13" y2="8"/></svg>' +
        '</button>' +
        '<button id="btn-zoom-fit" class="map-toolbar-btn map-zoom-label" aria-label="Reset zoom to fit">100%</button>' +
        '<button id="btn-zoom-in"  class="map-toolbar-btn" aria-label="Zoom in">' +
          '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="7" y="1" width="2" height="14" rx="1"/><rect x="1" y="7" width="14" height="2" rx="1"/></svg>' +
        '</button>' +
      '</div>' +
      
      '<div class="banner-box">' +
        '<div class="banner-container">' +
          '<div class="banner"><p><strong>' + name + '</strong></p></div>' +
          '<button id="map-picker-btn" aria-haspopup="true" aria-expanded="false" aria-controls="map-picker-panel">' +
            SVG_CHEVRON_DOWN +
          '</button>' +
        '</div>' +
      '</div>' +
    /*'</div>' +*/

      '<button id="btn-locations" class="map-toolbar-btn--small" aria-expanded="false" aria-controls="map-loclist">' + SVG_LOCATIONS + '</button>' +
    '<nav aria-label="Pages">' + NAV_LINKS + '</nav>' +
    '<!-- Nav toggle button \u2014 always shown on map pages (nav hidden at all widths) -->' +
    '<button id="btn-nav-toggle" aria-label="Open navigation" aria-expanded="false" aria-controls="mobile-nav">' +
      SVG_HAMBURGER +
    '</button>' +
    '<div id="map-picker-panel" role="listbox" aria-label="Select a map">' +
      pickerEntries +
    '</div>';

  /* ---- Mobile nav flyout ------------------------------------------------- */
  const mobileNav = document.createElement('div');
  mobileNav.id = 'mobile-nav';
  mobileNav.setAttribute('role', 'dialog');
  mobileNav.setAttribute('aria-modal', 'true');
  mobileNav.setAttribute('aria-label', 'Site navigation');
  mobileNav.hidden = true;
  mobileNav.innerHTML =
          '<button id="mobile-nav-close" aria-label="Close navigation">' + SVG_CLOSE_X + '</button>' +

    '<div class="mobile-nav-header">' +
      '<p class="mobile-nav-title"><a class="header-link" href="/index.html">The Wardens of Stoneford</a></p>' +
      '<div class="spacer" style="height: 0;">' + 
      '<img src="../art/emblem.svg" style="height:40px;width:40px;position:relative;top:-10px;padding-left:2px;z-index:500;" />' +
      '</div>' +
      //'<div class="spacer"></div>' +

    '</div>' +
    '<nav aria-label="Pages">' + NAV_LINKS.replace(/><a /g, '>\n    <a ').replace('<a ', '\n    <a ') + '\n  </nav>';

  const mobileNavBackdrop = document.createElement('div');
  mobileNavBackdrop.id = 'mobile-nav-backdrop';

  /* ---- <main> ------------------------------------------------------------ */
  const main = document.createElement('main');
  main.className = 'map-page';
  main.setAttribute('aria-label', 'Interactive map of ' + name);
  main.id = "main";
  main.innerHTML =
    '<div class="map-viewport-row">' +
      '<div class="map-gutter map-gutter--left" aria-hidden="true"></div>' +
      '<div class="map-viewport" aria-label="Scroll and pan to explore the map of ' + name + '">' +
        '<div class="map-frame">' +
          '<div id="map-band-top"></div>' +
          '<div class="map-wrap">' +
            '<img id="map-img" src="' + imgSrc + '" alt="Map of ' + name + '" width="' + imgW + '" height="' + imgH + '" loading="eager" draggable="false">' +
            '<svg id="map-svg" class="map-svg" viewBox="0 0 ' + imgW + ' ' + imgH + '" preserveAspectRatio="none" aria-hidden="true">' +
              '<!-- hotspot rects injected by map-interactive.js -->' +
            '</svg>' +
          '</div>' +
          '<div id="map-band-bottom"></div>' +
        '</div>' +
      '</div>' +

      
      '<div class="map-gutter map-gutter--right" aria-hidden="true"></div>' +

      '<!-- Detail drawer -->' +
      '<div id="map-drawer" role="dialog" aria-modal="true" aria-label="Location details" hidden>' +
        '<div class="drawer-resize-handle" aria-hidden="true"></div>' +
        '<div class="drawer-scroll">' +
          '<div class="drawer-header">' +
            '<h3 id="drawer-title"></h3>' +
            '<div class="drawer-header-actions">' +
              '<button class="drawer-locs-btn" aria-label="Open locations list" aria-controls="map-loclist" title="Locations">' +
                '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5a3 3 0 0 1 6 0"/><path d="M7 8h10l-1 11H8z"/><path d="M6 21h12"/><path d="M12 11c2 2 2 5 0 5s-2-3 0-5z"/></svg>' +
              '</button>' +
              '<button class="drawer-focus-btn" aria-label="Reset map to overview" title="Reset overview"></button>' +
              '<button class="drawer-close" aria-label="Close location details">' +
                '<svg class="drawer-close-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="7" y="1" width="2" height="14" rx="1"/><rect x="1" y="7" width="14" height="2" rx="1"/></svg>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="drawer-body" id="drawer-body"></div>' +
        '</div>' +
      '</div>' +
      
    '</div>' +



    '<div id="map-drawer-grip" aria-label="Reopen location details" role="button" tabindex="0" hidden>' +
      '<span id="drawer-grip-label"></span>' +
    '</div>' +

    '<!-- Locations list -->' +
    '<div id="map-loclist" role="dialog" aria-modal="true" aria-label="All locations" hidden>' +
      '<div class="loclist-header">' +
        '<h3 class="title">' + SVG_LOCATIONS + '<span>Locations</span></h3>' +
        '<button class="loclist-close" aria-label="Close locations list">' +
          '<svg class="loclist-close-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="7" y="1" width="2" height="14" rx="1" transform="rotate(45 8 8)"/><rect x="1" y="7" width="14" height="2" rx="1" transform="rotate(45 8 8)"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="loclist-body" id="loclist-body"></div>' +
    '</div>' +

    '<div id="map-backdrop"></div>';

  /* ---- Neighbor bands builder -------------------------------------------- */
  /* Builds the top (N/NW/NE) and bottom (S/SW/SE) band rows, plus injects the
     W and E bands as flex-column sidebands inside the map-frame grid.
     Called twice: once for 'top' (renders N row + left/right sidebands),
     once for 'bottom' (renders S row only — sidebands already emitted).

     Band placement rules (see NEIGHBOR-BANDS-PLAN.md § Data model):
       N/S         → horizontal band (top or bottom row)
       E/W         → vertical sideband (left/right column, inside map-wrap row)
       NE/NW/SE/SW → edge:'corner' (default) → its own corner cell
                     edge:'h' → horizontal band same side as N or S
                     edge:'v' → vertical sideband same side as E or W           */
  function buildNeighborBands(nbrs, slot) {
    if (!nbrs || !nbrs.length) return '';

    // Per-direction defaults for labelDir and labelSide.
    // Both are fully overridable per schema entry.
    //   labelDir:  'h' = label inline beside the arrow (flex row)
    //              'v' = label stacked above/below the arrow (flex column)
    //   labelSide: 'after'  = label after  arrow in DOM (right of / below arrow)
    //              'before' = label before arrow in DOM (left  of / above arrow)
    const DIR_DEFAULTS = {
      n:  { labelDir: 'v', labelSide: 'before' }, // text above the N arrow
      s:  { labelDir: 'v', labelSide: 'after'  }, // text below the S arrow
      e:  { labelDir: 'h', labelSide: 'after'  }, // arrow left (map side), text right
      w:  { labelDir: 'h', labelSide: 'before' }, // text left, arrow right (map side)
      ne: { labelDir: 'h', labelSide: 'after'  }, // arrow left,  text right  (arrow closest to NE map corner)
      nw: { labelDir: 'h', labelSide: 'before' }, // text left,   arrow right (arrow closest to NW map corner)
      se: { labelDir: 'h', labelSide: 'after'  }, // arrow left,  text right  (arrow closest to SE map corner)
      sw: { labelDir: 'h', labelSide: 'before' }, // text left,   arrow right (arrow closest to SW map corner)
    };


    function tabHtml(n) {
      const rot      = (DIR_BEARING[n.dir] || 0) + 90;
      const def      = DIR_DEFAULTS[n.dir] || { labelDir: 'h', labelSide: 'after' };
      const labelDir  = n.labelDir  || def.labelDir;
      const labelSide = n.labelSide || def.labelSide;
      const arrowSpan = '<span class="neighbor-tab-arrow" style="--arrow-rot:' + rot + 'deg">' + SVG_NEIGHBOR_ARROW + '</span>';
      const labelSpan = '<span class="neighbor-tab-label">' + esc(n.label) + '</span>';
      const inner     = labelSide === 'before' ? labelSpan + arrowSpan : arrowSpan + labelSpan;
      const attrs =
        ' data-dir="' + n.dir + '"' +
        ' data-label="' + esc(n.label) + '"' +
        ' data-dir-label="' + (DIR_LABEL[n.dir] || '') + '"' +
        (labelDir === 'v' ? ' data-label-dir="v"' : '') +
        ((n.icon || n.type) ? ' data-type="' + esc(n.icon || n.type) + '"' : '');
      if (n.action === 'open-location') {
        return '<button class="neighbor-tab"' + attrs +
          ' data-action="open-location"' +
          ' data-location-id="' + Number(n.locationId) + '">' +
          inner +
          '</button>';
      }
      return '<a class="neighbor-tab" href="' + n.href + '"' + attrs +
        ' data-href="' + n.href + '">' +
        inner +
        '</a>';
    }

    // For non-mobile multi-entry bands: single summary tab + hidden <template> data carriers.
    function multiTabHtml(dir, entries) {
      const rot       = (DIR_BEARING[dir] || 0) + 90;
      const def       = DIR_DEFAULTS[dir] || { labelDir: 'h', labelSide: 'after' };
      const labelDir  = def.labelDir;
      const labelSide = def.labelSide;
      const arrowSpan = '<span class="neighbor-tab-arrow" style="--arrow-rot:' + rot + 'deg">' + SVG_NEIGHBOR_ARROW + '</span>';
      const labelSpan = '<span class="neighbor-tab-label">' + esc(DIR_LABEL[dir] || dir) + '</span>';
      const inner     = labelSide === 'before' ? labelSpan + arrowSpan : arrowSpan + labelSpan;
      const labelDirAttr = labelDir === 'v' ? ' data-label-dir="v"' : '';
      // Render summary button + hidden data tabs (used by JS dropdown)
      const summaryBtn = '<button class="neighbor-tab neighbor-tab--multi"' + labelDirAttr +
        ' data-dir="' + dir + '" data-dir-label="' + (DIR_LABEL[dir] || '') + '">' +
        inner + '</button>';
      const hiddenTabs = entries.map(n => {
        // Hidden data carriers — not visible, used by showNeighborDropdown
        const attrs = ' data-dir="' + n.dir + '" data-label="' + esc(n.label) + '" data-dir-label="' + (DIR_LABEL[n.dir] || '') + '"' +
          ((n.icon || n.type) ? ' data-type="' + esc(n.icon || n.type) + '"' : '');
        if (n.action === 'open-location') {
          return '<template data-action="open-location" data-location-id="' + Number(n.locationId) + '"' + attrs + '></template>';
        }
        return '<template data-href="' + esc(n.href) + '"' + attrs + '></template>';
      }).join('');
      return summaryBtn + hiddenTabs;
    }

    // Classify each neighbor into its band slot
    const bands = { n: [], s: [], e: [], w: [], nw: [], ne: [], sw: [], se: [] };
    nbrs.forEach(function (n) {
      const d   = n.dir;
      const isCornerDir = (d === 'ne' || d === 'nw' || d === 'se' || d === 'sw');
      const edg = n.edge || (isCornerDir ? 'corner' : 'h');
      if (d === 'n' || d === 's' || d === 'e' || d === 'w') {
        bands[d].push(n);
      } else if (edg === 'corner') {
        bands[d].push(n);                              // own corner cell
      } else if (edg === 'v') {
        bands[d === 'ne' || d === 'se' ? 'e' : 'w'].push(n);
      } else {                                         // 'h' default
        bands[d === 'ne' || d === 'nw' ? 'n' : 's'].push(n);
      }
    });

    // Cardinal bands (N/S/W/E) always render — even when empty they provide
    // a consistent margin so the map image never touches the viewport edge.
    // Corner cells are only rendered when they have content (no min-size).
    function bandDiv(cls, entries, alwaysRender) {
      if (!entries.length && !alwaysRender) return '';
      const dir = cls.replace('map-band-', '');
      // Multi-entry: single summary tab (desktop) + hidden data templates
      const content = entries.length > 1 ? multiTabHtml(dir, entries)
                    : entries.length === 1 ? tabHtml(entries[0])
                    : '';
      return '<div class="' + cls + '">' + content + '</div>';
    }

    if (slot === 'top') {
      return bandDiv('map-band-nw', bands.nw) +
             bandDiv('map-band-n',  bands.n,  true) +
             bandDiv('map-band-ne', bands.ne) +
             bandDiv('map-band-w',  bands.w,  true) +
             bandDiv('map-band-e',  bands.e,  true);
    } else {
      return bandDiv('map-band-sw', bands.sw) +
             bandDiv('map-band-s',  bands.s,  true) +
             bandDiv('map-band-se', bands.se);
    }
  }

  /* Simple HTML escaper used by buildNeighborBands */
  function esc(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // Expose so map-interactive.js can call it after the JSON fetch resolves.
  window.buildNeighborBands = buildNeighborBands;

  /* ---- <footer> ---------------------------------------------------------- */
  const footer = document.createElement('footer');
  footer.innerHTML = /*FOOTER_PARAGRAPH*/ "";

  /* ---- Tooltip ----------------------------------------------------------- */
  const tooltip = document.createElement('div');
  tooltip.id = 'map-tooltip';
  tooltip.setAttribute('role', 'tooltip');

  /* ---- Inject into <body> ------------------------------------------------ */
  document.body.appendChild(header);
  document.body.appendChild(mobileNav);
  document.body.appendChild(mobileNavBackdrop);
  document.body.appendChild(main);
  //document.body.appendChild(footer);
  document.body.appendChild(tooltip);

  /* ---- Mobile nav flyout logic ------------------------------------------- */
  (function () {
    const btn      = document.getElementById('btn-nav-toggle');
    const panel    = document.getElementById('mobile-nav');
    const backdrop = document.getElementById('mobile-nav-backdrop');
    const closeBtn = document.getElementById('mobile-nav-close');
    if (!btn) return;

    function openNav() {
      panel.hidden = false;
      panel.removeAttribute('hidden');
      const headerBottom = (document.querySelector('#mobile-nav .mobile-nav-header').getBoundingClientRect().height);
      document.documentElement.style.setProperty('--nav-top', headerBottom + 'px');
      requestAnimationFrame(() => panel.classList.add('open'));
      backdrop.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      closeBtn.focus();
    }
    function closeNav() {
      panel.classList.remove('open');
      backdrop.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      setTimeout(() => { panel.hidden = true; }, 260);
    }

    btn.addEventListener('click', () => {
      panel.classList.contains('open') ? closeNav() : openNav();
    });
    closeBtn.addEventListener('click', closeNav);
    backdrop.addEventListener('click', closeNav);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });

    panel.querySelectorAll('nav *').forEach(a => a.addEventListener('click', closeNav));

    // Block touch scroll from bleeding through to the map/page behind the panel.
    // overscroll-behavior:contain only works when the element itself scrolls;
    // when content is short, preventDefault on touchmove is the reliable fix.
    // Bugged Code, scrolling is blocked unless you hold down the touch for a beat and then scroll, will be disabled for now.
    panel.addEventListener('touchmove', e => {
      /*
      const atTop    = panel.scrollTop === 0;
      const atBottom = panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 1;
      const goingUp   = e.touches[0].clientY > (panel._lastTouchY || e.touches[0].clientY);
      const goingDown = !goingUp;
      if ((atTop && goingUp) || (atBottom && goingDown)) {
        e.preventDefault();
      }
      panel._lastTouchY = e.touches[0].clientY;*/
    }, { passive: false });
    panel.addEventListener('touchstart', e => { /*panel._lastTouchY = e.touches[0].clientY; */}, { passive: true });
  })();

  /* ---- Map-picker dropdown logic ----------------------------------------- */
  (function () {
    const btn   = document.getElementById('map-picker-btn');
    const panel = document.getElementById('map-picker-panel');
    if (!btn || !panel) return;

    function openPicker() {
      // Measure header bottom edge and pin the panel just below it
      const headerBottom = document.querySelector('header').getBoundingClientRect().bottom;
      document.documentElement.style.setProperty('--picker-top', headerBottom + 'px');
      panel.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
    }
    function closePicker() {
      panel.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      panel.classList.contains('open') ? closePicker() : openPicker();
    });

    // Close on any entry click (navigation handles the actual redirect)
    panel.querySelectorAll('.map-picker-entry').forEach(function (a) {
      a.addEventListener('click', closePicker);
    });

    // Close on outside click
    document.addEventListener('click', function (e) {
      if (panel.classList.contains('open') && !panel.contains(e.target) && e.target !== btn) {
        closePicker();
      }
    });

    // Close on Escape (but don't interfere with the mobile-nav Escape handler)
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('open')) closePicker();
    });
  })();
})();

// Use this to jump to the main id (which is the main element)
/*window.addEventListener("DOMContentLoaded", (e) => {
  window.scroll(0, document.getElementById("main").offsetTop);
});*/