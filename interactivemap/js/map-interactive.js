/* ==========================================================================
   map-interactive.js
   Shared interactive map logic for all map-*.html pages.

   Usage: before loading this script, define a MAP_CONFIG global:

     <script>
       const MAP_CONFIG = {
         dataUrl:  'data/willip-locations.json',  // path to locations JSON
         imgW:     1448,                           // natural image width  (px)
         imgH:     1086                            // natural image height (px)
       };
     </script>
     <script src="map-interactive.js"></script>
   ========================================================================== */

(function () {
  const { dataUrl, imgW, imgH } = window.MAP_CONFIG;

  const svg         = document.getElementById('map-svg');
  const drawer      = document.getElementById('map-drawer');
  const drawerScroll = drawer.querySelector('.drawer-scroll');
  const drawerTitle = document.getElementById('drawer-title');
  const drawerBody  = document.getElementById('drawer-body');
  const loclist     = document.getElementById('map-loclist');
  const loclistBody = document.getElementById('loclist-body');
  const backdrop    = document.getElementById('map-backdrop');
  const tooltip     = document.getElementById('map-tooltip');
  const btnLocs     = document.getElementById('btn-locations');
  const viewport    = document.querySelector('.map-viewport');
  const frame       = viewport.querySelector('.map-frame');   // centering container (may be null if no neighbors)
  const wrap        = viewport.querySelector('.map-wrap');
  const mapImg      = document.getElementById('map-img');

  // ---- Runtime data loaded from JSON files --------------------------------
  // All populated before rendering begins (see fetch sequence below).
  // godData:    flat alias→entry map  { <name or alias>: { id, name, domain, symbol, href } }
  // npcData:    flat alias→entry map  { <name or alias>: { id, name, href, portrait, ... } }
  // partyData:  flat alias→entry map  { <key or alias>:  { key, label, img, href } }
  // locationIndex: { <mapname>: { <slug or id-string>: { slug, id, name } } }
  let godData       = {};
  let npcData       = {};
  let partyData     = {};
  let locationIndex = {};

  // Unknown entity portrait — dark tile with a circled ?, for codenames and
  // identities not yet confirmed to be a specific person.
  const UNKNOWN_ENTITY_PORTRAIT = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" width="72" height="72">' +
      '<rect width="72" height="72" rx="4" fill="#1e2a2e"/>' +
      '<circle cx="36" cy="36" r="26" fill="none" stroke="#6a8fa0" stroke-width="3"/>' +
      '<text x="36" y="46" font-family="Georgia,serif" font-size="34" font-weight="bold" ' +
        'text-anchor="middle" fill="#6a8fa0">?</text>' +
    '</svg>'
  );

  // ---- NPC portrait overrides ---------------------------------------------
  // For codenames / unknown entities that have no npcs.html entry and thus
  // won't appear in npcData. The {{npc:}} renderer checks this after npcData.
  const NPC_IMGS = {
    'The Still Eye': UNKNOWN_ENTITY_PORTRAIT,
  };

  // ---- Location type vocabulary -------------------------------------------
  // See DATA-FORMAT.md for full vocabulary list and info on how to expand
  //
  // ---- Location type icons ------------------------------------------------
  // Inline SVG strings sourced from icons/ (project root, outside stoneford/).
  // All normalised to: width/height="1em", fill/stroke="currentColor", aria-hidden="true".
  // Size controlled by CSS font-size on .loc-type-icon (24px list/tooltip, 28px drawer title).
  // Color driven by currentColor (gold default, blue in h3).
  const LOCATION_ICONS = {
    tavern:    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M19.125 4.532c-.93-.983-2.344-1-3.25-1s-.906-.594-.906-.594v.001h-.022l.022-1.439H3.906l.25 20.5s-.479.791 4.99.791c5.47 0 5.511-.916 5.511-.916l.043-2.818c.424-.168 1.081-.259 2.113-.181 3.719.281 3.729-7.354 3.729-7.354s.177-5.302-1.417-6.99zM16 16.72c-.692-.042-1.057-.271-1.257-.508l.16-10.431c.262-.205.622-.342 1.128-.342 2.156 0 2.313.75 2.313 5.75S17.531 16.814 16 16.72z"/></svg>',
    inn:       '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 11 11" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M1.5,2C1.2239,2,1,2.2239,1,2.5v6C1,8.7761,1.2239,9,1.5,9S2,8.7761,2,8.5V8h7v0.5C9,8.7761,9.2239,9,9.5,9S10,8.7761,10,8.5v-1C10,7.2239,9.7761,7,9.5,7H2V2.5C2,2.2239,1.7761,2,1.5,2z M3.5,2c-0.5523,0-1,0.4477-1,1s0.4477,1,1,1s1-0.4477,1-1S4.0523,2,3.5,2z M6,3C5.4477,3,5,3.4477,5,4v1H3C2.7239,5,2.5,5.2239,2.5,5.5S2.7239,6,3,6h7V5c0-1.1046-0.8954-2-2-2H6z"/></svg>',
    temple:    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M7.5 0L5 3L5 13L10 13L10 3L7.5 0ZM8.5 6L8.5 9L8.5 9L6.5 9L6.5 6C6.5 5.45 6.95 5 7.5 5C8.05 5 8.5 5.45 8.5 6ZM4 14L4 15L11 15L11 14L4 14Z"/></svg>',
    pagoda:    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="8.9648 968.24 85 76" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="m32.477 1003.1h37.901c0.5975 13.091 2.2675 25.645 6.9175 41.171h9.7525c-4.97-15.76-6.7275-28-7.345-41.171h6.6238 0.19625v-7.5225h-0.19625-6.8638c-0.07-3.6112-0.09-7.3438-0.095-11.285h6.6738s-0.18375-2.575 1.3488-2.575c5.0288 0 6.5012-12.634 6.5012-12.634s-9.445 2.4538-13.37 2.4538h-58.188c-3.925 0-13.37-2.4538-13.37-2.4538s1.4712 12.634 6.5012 12.634c1.5325 0 1.3488 2.575 1.3488 2.575h6.6725c-0.005 3.9412-0.02375 7.6738-0.09375 11.285h-6.865-0.19625v7.5225h0.19625 6.625c-0.6175 13.171-2.375 25.411-7.3462 41.171h9.7538c4.6488-15.526 6.32-28.08 6.9162-41.171m22.974-18.808h14.596c0.005 3.8988 0.02375 7.6362 0.095 11.285h-14.691v-11.285m-22.642 0h14.598v11.285h-14.692c0.07125-3.6488 0.09-7.3862 0.095-11.285"/></svg>',
    castle:    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M11,4H4C3.4477,4,3,3.5523,3,3V0.5C3,0.2239,3.2239,0,3.5,0S4,0.2239,4,0.5V2h1V1c0-0.5523,0.4477-1,1-1s1,0.4477,1,1v1h1V1c0-0.5523,0.4477-1,1-1s1,0.4477,1,1v1h1V0.5C11,0.2239,11.2239,0,11.5,0S12,0.2239,12,0.5V3C12,3.5523,11.5523,4,11,4z M14,14.5c0,0.2761-0.2239,0.5-0.5,0.5h-12C1.2239,15,1,14.7761,1,14.5S1.2239,14,1.5,14H2c0.5523,0,1-0.4477,1-1c0,0,1-6,1-7c0-0.5523,0.4477-1,1-1h5c0.5523,0,1,0.4477,1,1c0,1,1,7,1,7c0,0.5523,0.4477,1,1,1h0.5c0.2723-0.0001,0.4946,0.2178,0.5,0.49V14.5z M9,10.5C9,9.6716,8.3284,9,7.5,9S6,9.6716,6,10.5V14h3V10.5z"/></svg>',
    market:    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M1 1L1 1.93L1 2.86C1 3.88 1.83 4.71 2.86 4.71C3.88 4.71 4.71 3.88 4.71 2.86L5.64 2.86C5.64 3.88 6.47 4.71 7.5 4.71C8.53 4.71 9.36 3.88 9.36 2.86L10.29 2.86C10.29 3.88 11.12 4.71 12.14 4.71C13.17 4.71 14 3.88 14 2.86L14 1.93L14 1L12.14 1L1 1ZM1 5.64L1 9.36L1 11.21L1 14L2.86 14L2.86 11.21L12.14 11.21L12.14 14L14 14L14 11.21L14 9.36L14 5.64L12.14 5.64L12.14 9.36L2.86 9.36L2.86 5.64L1 5.64Z"/></svg>',
    guild:     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M20,16a5,5,0,0,0,10,0,1,1,0,0,0-.1055-.4473L25.896,7.5562a.8913.8913,0,0,0-.0454-.0816A1,1,0,0,0,25,7H18.8218A3.0155,3.0155,0,0,0,17,5.1841V2H15V5.1841A3.0155,3.0155,0,0,0,13.1782,7H7a1,1,0,0,0-.8945.5527l-4,8A1,1,0,0,0,2,16a5,5,0,0,0,10,0,1,1,0,0,0-.1055-.4473L8.6182,9h4.56A3.0147,3.0147,0,0,0,15,10.8154V28H6v2H26V28H17V10.8159A3.0155,3.0155,0,0,0,18.8218,9h4.56l-3.2763,6.5527A1,1,0,0,0,20,16ZM7,19a2.9958,2.9958,0,0,1-2.8152-2h5.63A2.9956,2.9956,0,0,1,7,19Zm2.3821-4H4.6179L7,10.2363ZM16,9a1,1,0,1,1,1-1A1.0009,1.0009,0,0,1,16,9Zm9,10a2.9958,2.9958,0,0,1-2.8152-2h5.63A2.9956,2.9956,0,0,1,25,19Zm0-8.7637L27.3821,15H22.6179Z"/></svg>',
    bank:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M9.58 7.36L12.34 5.81L11.38 4.12L8.62 5.68L9.58 7.36ZM4.07 8.8L8.73 6.17L9.21 7.01L4.55 9.64L4.07 8.8ZM3.5 9.12L3.98 9.96L1.58 11.32L1.1 10.48L3.5 9.12ZM4.15 9.96C4.19 10.03 4.29 10.04 4.37 10C4.46 9.95 4.5 9.86 4.46 9.79L3.9 8.8C3.86 8.74 3.76 8.72 3.68 8.77C3.59 8.82 3.55 8.91 3.59 8.98L4.15 9.97L4.15 9.96ZM0.6 10.5C0.7 10.45 0.8 10.43 0.9 10.43L1.52 11.51C1.47 11.6 1.4 11.67 1.3 11.73C1.03 11.88 0.68 11.79 0.53 11.53L0.38 11.25C0.25 11.02 0.3 10.73 0.52 10.56L0.6 10.5ZM8.35 5.36C8.42 5.49 8.59 5.53 8.72 5.46L11.14 4.1C11.27 4.03 11.31 3.86 11.24 3.73C11.17 3.6 11 3.56 10.87 3.63L8.46 5C8.33 5.07 8.28 5.23 8.36 5.36L8.35 5.36ZM8.01 4.77C8.09 4.9 8.25 4.94 8.38 4.87L10.8 3.51C10.93 3.44 10.97 3.27 10.9 3.14C10.83 3.01 10.67 2.96 10.53 3.04L8.12 4.4C8 4.47 7.96 4.6 7.99 4.71L8.01 4.77ZM10.06 8.35C10.13 8.48 10.3 8.52 10.43 8.45L12.84 7.09C12.97 7.01 13.02 6.85 12.95 6.72C12.87 6.59 12.71 6.55 12.58 6.62L10.16 7.98C10.03 8.06 9.98 8.22 10.06 8.35ZM9.72 7.76C9.79 7.89 9.95 7.93 10.09 7.86L12.5 6.5C12.63 6.42 12.68 6.26 12.61 6.13C12.53 6 12.37 5.96 12.24 6.03L9.82 7.39C9.71 7.46 9.66 7.59 9.7 7.7L9.72 7.76ZM13.77 10.18L9.51 10.18L9.51 10.67L13.77 10.67L13.77 10.18ZM8.58 11.2C8.61 11.04 8.75 10.91 8.92 10.91L14.36 10.91C14.51 10.91 14.63 11.01 14.68 11.13L14.7 11.2L14.7 12L8.57 12L8.57 11.2L8.58 11.2Z"/></svg>',
    gaming:    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M4.14 1.14C3.46 1.19 2.81 1.57 2.44 2.21L0.29 5.93C-0.3 6.96 0.03 8.25 1.06 8.84L4.78 10.98C4.93 11.07 5.09 11.17 5.25 11.22L5.25 7.47C5.25 5.71 6.7 4.25 8.46 4.25L9.77 4.25C9.59 3.99 9.36 3.75 9.07 3.58L5.35 1.44C4.96 1.22 4.55 1.11 4.14 1.14L4.14 1.14ZM4.47 1.9C5.07 1.9 5.59 2.31 5.75 2.89C5.94 3.61 5.52 4.34 4.8 4.53C4.09 4.72 3.36 4.3 3.16 3.59C2.97 2.87 3.4 2.14 4.11 1.95C4.23 1.91 4.35 1.9 4.47 1.9L4.47 1.9ZM2.2 5.84C2.8 5.84 3.32 6.25 3.48 6.83C3.67 7.54 3.24 8.28 2.53 8.47C1.82 8.66 1.08 8.23 0.89 7.52C0.7 6.81 1.12 6.07 1.84 5.88C1.95 5.85 2.08 5.83 2.2 5.84L2.2 5.84ZM8.46 5.32C7.28 5.32 6.32 6.28 6.32 7.47L6.32 11.75C6.32 12.94 7.28 13.9 8.46 13.9L12.75 13.9C13.94 13.9 14.89 12.94 14.89 11.75L14.89 7.47C14.89 6.28 13.94 5.32 12.75 5.32L8.46 5.32ZM12.75 6.13C13.1 6.13 13.44 6.27 13.7 6.52C13.95 6.77 14.09 7.11 14.09 7.47C14.09 7.82 13.95 8.16 13.7 8.41C13.44 8.67 13.1 8.81 12.75 8.81C12.01 8.81 11.41 8.21 11.41 7.47C11.41 6.73 12.01 6.13 12.75 6.13L12.75 6.13ZM8.46 10.41C8.82 10.41 9.16 10.55 9.41 10.81C9.66 11.06 9.8 11.4 9.8 11.75C9.8 12.49 9.2 13.09 8.46 13.09C7.72 13.09 7.12 12.49 7.12 11.75C7.12 11.4 7.26 11.06 7.52 10.81C7.77 10.55 8.11 10.41 8.46 10.41L8.46 10.41Z"/></svg>',
    shop:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 333.33269 333.33269" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="m 49.999906,316.66606 0,-16.66664 16.666634,0 0,-133.33308 c 0,0 -8.333317,8.44665 -16.666634,8.44665 -8.333318,0 -16.666635,-8.44665 -16.666635,-8.44665 l 36.666596,-96.666475 46.666573,0 0,-6.666652 -16.666632,0 0,-46.666576 133.333082,0 0,46.666576 -16.66664,0 0,6.666652 46.66658,0 36.66659,96.666475 c 0,0 -8.33331,8.44665 -16.66663,8.44665 -8.33332,0 -16.66663,-8.44665 -16.66663,-8.44665 l 0,133.33308 16.66663,0 0,16.66664 z m 83.333174,-16.66664 0,-99.9998 -49.999906,0 0,99.9998 z m 33.33327,-99.9998 0,49.9999 83.33317,0 0,-49.9999 z m -49.99991,-116.666447 -33.333266,0 0,83.333167 c 0,0 8.333317,8.44665 16.666634,8.44665 8.333322,0 16.666632,-8.44665 16.666632,-8.44665 z m 33.33327,0 0,83.333167 c 0,0 8.33332,8.44665 16.66664,8.44665 8.33332,0 16.66663,-8.44665 16.66663,-8.44665 l 0,-83.333167 z m 66.66654,0 0,83.333167 c 0,0 8.33332,8.44665 16.66664,8.44665 8.33331,0 16.66663,-8.44665 16.66663,-8.44665 l 0,-83.333167 z m -86.6665,-13.333308 0,-6.666652 73.33319,0 0,6.666652 z"/></svg>',
    warehouse: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M5 11L2 11L2 14L5 14ZM13 11L10 11L10 14L13 14ZM9 11L6 11L6 14L9 14ZM11 7L11 10L8 10L8 7ZM7 7L7 10L4 10L4 7ZM7.5 0L15 4L15 6L7.5 2L0 6L0 4Z"/></svg>',
    school:    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="m 2.2526,5.7943 l 0,12.9957 c 3.249,-2.03 6.498,-2.03 9.7474,0 c 3.249,-2.03 6.498,-2.03 9.747,0 l 0,-12.9957 C 18.498,3.7637 15.249,3.7637 12,5.7943 c -3.2793,-1.9405 -6.8503,-1.7762 -9.7474,0 z m 8.1224,1.726 l 0,8.0207 C 8.3081,14.851 6.4129,14.674 4.537,15.389 l 0,-8.2239 c 2.287,-1.0085 4.48,-0.5243 5.838,0.3552 z m 9.088,-0.3552 l 0,8.2239 c -2.297,-0.718 -4.023,-0.457 -5.839,0.152 l 0,-8.0207 c 1.866,-1.0392 3.67,-1.3169 5.839,-0.3552 z"/></svg>',
    residence: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 23.811 23.669" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M11.906,0L0,8.504V23.669H23.811V8.504ZM3.118,11.764H7.370V16.016H3.118ZM16.441,11.764H20.693V16.016H16.441ZM9.675,16.330H14.136V23.669H9.675Z"/></svg>',
    mine:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25.66428 27.40275" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M8.58448,24.11637H2.90963c.206-4.80512-.64075-9.55368.67039-14.23813C4.85779,5.313,8.09562,2.9769,12.83265,2.963c4.74823-.01391,7.97,2.32714,9.32855,6.83143a10.94789,10.94789,0,0,1,.5977,2.87842c.06964,3.67912.02812,7.36036.02812,11.3285H17.121c0-2.279.03882-4.57458-.01192-6.86813-.04288-1.93825-.55963-3.68732-2.5679-4.50464-2.81925-1.14737-5.38322.45672-5.81272,3.69243-.177,1.33367-.091,2.70127-.144,4.05268C8.53751,21.5719,8.65413,22.76905,8.58448,24.11637Z"/></svg>',
    ruin:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 13.23639 13.12815" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M0,0H13.23639V13.12815H8.9V6.64169H4.50776V13.01H0Z"/></svg>',
    landmark:  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 35 35" width="1em" height="1em" fill="currentColor" aria-hidden="true"><polygon points="32.3 2.9 17.5 13.1 2.8 2.9 12.3 17.5 2.8 32.1 17.5 22 32.3 32.1 22.3 17.5 32.3 2.9"/><polygon points="17.5 0 20.5 14.5 35 17.5 20.5 20.5 17.5 35 14.5 20.5 0 17.5 14.5 14.5 17.5 0"/></svg>',
    hospital:  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" aria-hidden="true"><rect x="6" y="1" width="4" height="14" rx="1"/><rect x="1" y="6" width="14" height="4" rx="1"/></svg>',
    road:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="1em" height="1em" fill="currentColor" aria-hidden="true"><g transform="translate(0.1642445,-0.2505)"><path d="m 3.904,0.25 c 0.56,0 1.119,0 1.679,0 -0.149,3.993 -0.294,7.99 -0.428,12 -1.635,0 -3.27,0 -4.905,0 0,-0.034 0,-0.07 0,-0.104 C 1.492,8.205 2.672,4.2 3.904,0.25 z"/><path d="m 7.7589388,0.251 c -0.5613137,0 -1.1216251,0 -1.6829388,0 0.1493495,3.9929999 0.2946897,7.9899997 0.4290041,12 1.6388356,0 3.2776712,0 4.9165069,0 0,-0.034 0,-0.07 0,-0.104 C 10.176597,8.2059997 8.993829,4.2009999 7.7589388,0.251 z"/></g></svg>',
    water:     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32.247 33.081" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M32.247,23.59a12.493,12.493,0,0,1-2.542,5.322c-3.448,4.682-6.558,5.321-11.577,2.416-1.293-.748-2.507-1.637-3.738-2.49C8.51,24.762,7.245,24.437.109,25.355A14.121,14.121,0,0,1,3.773,19.58c3.046-2.996,5.823-3.431,9.484-1.357a42.584,42.584,0,0,1,4.544,3.088C21.972,24.449,26.334,26.557,32.247,23.59Z"/><path d="M32.216,6.788a11.91,11.91,0,0,1-3.046,5.839c-3.29,4.064-6.372,4.599-10.904,1.944-1.43-.838-2.755-1.856-4.127-2.793C8.371,7.84,6.76,7.445,0,8.436A15.074,15.074,0,0,1,4.93,1.65,6.18,6.18,0,0,1,12.355.906a29.246,29.246,0,0,1,3.82,2.335C20.89,6.891,25.702,10.038,32.216,6.788Z"/></svg>',
    forest:    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M14,5.75c0.0113-0.6863-0.3798-1.3159-1-1.61C12.9475,3.4906,12.4014,2.9926,11.75,3c-0.0988,0.0079-0.1962,0.0281-0.29,0.06c-0.0607-0.66-0.6449-1.1458-1.3048-1.0851C9.8965,1.9987,9.6526,2.1058,9.46,2.28l0,0c0-0.6904-0.5596-1.25-1.25-1.25S6.96,1.5896,6.96,2.28C6.96,2.28,7,2.3,7,2.33C6.4886,1.8913,5.7184,1.9503,5.2797,2.4618C5.1316,2.6345,5.0347,2.8451,5,3.07C4.8417,3.0195,4.6761,2.9959,4.51,3C3.6816,2.9931,3.0044,3.659,2.9975,4.4874C2.9958,4.6872,3.0341,4.8852,3.11,5.07C2.3175,5.2915,1.8546,6.1136,2.0761,6.9061C2.2163,7.4078,2.6083,7.7998,3.11,7.94c0.2533,0.7829,1.0934,1.2123,1.8763,0.959C5.5216,8.7258,5.9137,8.2659,6,7.71C6.183,7.8691,6.4093,7.9701,6.65,8v5L5,14h5l-1.6-1v-2c0.7381-0.8915,1.6915-1.5799,2.77-2c0.8012,0.1879,1.603-0.3092,1.7909-1.1103C12.9893,7.7686,13.0025,7.6444,13,7.52c0.0029-0.0533,0.0029-0.1067,0-0.16C13.6202,7.0659,14.0113,6.4363,14,5.75z M8.4,10.26V6.82C8.6703,7.3007,9.1785,7.5987,9.73,7.6h0.28c0.0156,0.4391,0.2242,0.849,0.57,1.12C9.7643,9.094,9.0251,9.6162,8.4,10.26z"/></svg>',
    harbor:    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 11 11" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M11,9.45v0.77c-0.2167,0.0089-0.4213,0.1022-0.57,0.26c-0.2266,0.2196-0.5054,0.3779-0.81,0.46c-0.5149,0.1365-1.0639,0.0296-1.49-0.29L7.8,10.38c-0.2669-0.2313-0.6631-0.2313-0.93,0c-0.12,0.09-0.23,0.2-0.35,0.28c-0.6333,0.452-1.4889,0.4316-2.1-0.05l-0.33-0.27c-0.2457-0.185-0.5843-0.185-0.83,0c-0.16,0.11-0.3,0.25-0.46,0.36c-0.601,0.4185-1.399,0.4185-2,0l-0.26-0.21C0.4009,10.3346,0.2078,10.238,0,10.22V9.45c0.2162-0.0231,0.4345,0.015,0.63,0.11C0.8642,9.6894,1.0882,9.8365,1.3,10c0.1841,0.1814,0.4478,0.2567,0.7,0.2c0.093-0.0244,0.181-0.0651,0.26-0.12c0.13-0.09,0.25-0.2,0.38-0.3c0.616-0.4518,1.454-0.4518,2.07,0l0.4,0.31c0.2416,0.1752,0.5684,0.1752,0.81,0l0.4-0.31c0.6181-0.4567,1.4619-0.4567,2.08,0l0.38,0.3c0.2437,0.18,0.5763,0.18,0.82,0L10,9.77C10.2882,9.5546,10.6403,9.4419,11,9.45zM2.61,7.61L1,5l1-0.91V1.15C2.0163,0.5061,2.546-0.0057,3.19,0h4.62C8.454-0.0057,8.9837,0.5061,9,1.15v2.94L10,5L8.39,7.62C7.5729,7.0755,6.4952,7.1324,5.74,7.76L5.5,8l0,0L5.3,7.82C4.5536,7.1506,3.4512,7.0646,2.61,7.61zM2.81,3.61L5.5,2l2.69,1.63V1.15c0.0114-0.1985-0.1403-0.3686-0.3388-0.38c-0.0137-0.0008-0.0275-0.0008-0.0412,0H3.19C2.9915,0.7586,2.8214,0.9103,2.81,1.1088c-0.0008,0.0137-0.0008,0.0275,0,0.0412v2.48V3.61z"/></svg>',
    gate:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M2 1L13 1C13.55 1 14 1.45 14 2L14 14L12 14L12.01 7.5C12.01 5.02 10 3 7.52 3L7.52 3C5.03 3 3.01 5.01 3.01 7.5L3 14L1 14L1 2C1 1.45 1.45 1 2 1Z"/></svg>',
    stable:    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 466 462" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M181.106 455.944C109.73 438.652 42.974 379.288 14.979 308.211C-10.568 243.35-2.746 135.239 33.169 56.774C47.725 24.975 71.517 0 87.256 0C100.222 0 115.36 11.408 115.36 21.179C115.36 25.627 107.672 48.348 98.276 71.67C69.593 142.866 64.014 183.3 75.434 237.243C89.01 301.375 121.068 347.363 166.849 368.382C189.859 378.946 198.037 380.44 233.026 380.473C267.365 380.507 276.252 378.967 296.566 369.472C353.271 342.968 387.19 287.05 394.957 207.262C398.671 169.115 391.837 134.296 369.271 76.392C348.434 22.925 347.478 16.832 358.378 6.96C376.892-9.807 406.388 6.465 427.352 45.012C453.885 93.798 472.065 196.431 464.12 252.578C456.419 306.996 433.007 353.906 394.135 392.808C336.438 450.547 256.556 474.222 181.106 455.944ZM113.853 380.565C117.298 371.579 104.148 353.262 94.251 353.262C84.153 353.262 83.548 362.516 92.73 376.54C100.37 388.209 110.203 390.083 113.853 380.565ZM373.12 376.037C381.521 364.494 379.9 353.262 369.832 353.262C361.502 353.262 349.096 372.471 352.2 380.565C355.787 389.92 364.367 388.063 373.12 376.037Z"/></svg>',
    // farm/wheat — upright wheat stalk; from data/icons/wheat-upright.svg (split from wheat-alt.svg)
    farm:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 0 38 100" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M15.248,97.137l-1.357-13.664c0-1.257,1.602-0.144,3.623-0.144l0,0c2.005,0,3.626-1.113,3.626,0.144l0,0l-1.136,13.326  C20.004,99.709,15.248,98.524,15.248,97.137z"/><path d="M9.431,52.654c-9.954-4.499-9.144-11.582-9.144-11.582c-1.256,2.5,1.416,24.309,11.79,24.309  C16.719,65.381,20.619,57.679,9.431,52.654z"/><path d="M9.431,37.244c-9.954-4.485-9.144-11.568-9.144-11.568c-1.256,2.494,1.416,24.309,11.79,24.309  C16.719,49.985,20.619,42.283,9.431,37.244z"/><path d="M9.431,22.297c-9.954-4.466-9.144-11.562-9.144-11.562c-1.256,2.5,1.416,24.296,11.79,24.296  C16.719,35.031,20.619,27.349,9.431,22.297z"/><path d="M23.233,65.381c10.374,0,13.033-21.809,11.79-24.309c0,0,0.804,7.083-9.156,11.582  C14.691,57.679,18.578,65.381,23.233,65.381z"/><path d="M9.431,68.434c-9.954-4.498-9.144-11.581-9.144-11.581c-1.256,2.5,1.416,24.309,11.79,24.309  C16.719,81.162,20.619,73.46,9.431,68.434z"/><path d="M23.233,81.162c10.374,0,13.033-21.809,11.79-24.309c0,0,0.804,7.083-9.156,11.581  C14.691,73.46,18.578,81.162,23.233,81.162z"/><path d="M23.233,49.985c10.374,0,13.033-21.815,11.79-24.309c0,0,0.804,7.083-9.156,11.568  C14.691,42.283,18.578,49.985,23.233,49.985z"/><path d="M23.233,35.031c10.374,0,13.033-21.796,11.79-24.296c0,0,0.804,7.096-9.156,11.562  C14.691,27.349,18.578,35.031,23.233,35.031z"/><path d="M18.376,23.462C29.381,23.462,17.771,0,17.771,0C16.371,2.207,7.374,23.462,18.376,23.462z"/></svg>',
    mountain:  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M5.5,99 L43.4,26.2 56.2,51 77.8,14.9 127.8,98.7 Z"/></svg>',
    standing_stone: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 28" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M3,27 V10 A10,10,0,0,1,23,10 V27 Z"/></svg>',
    // mountain_cave — isosceles triangle with two smaller triangular cutouts (cave openings); from icons/mountain-cave.svg
    mountain_cave: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36.66016 32.73683" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.329,0 L3.25,29.737 L0,32.737 L36.66,32.737 L34.93,29.737 L25.197,8.737 L22.818,13.737 Z M16.498,8.768 L12.812,16.368 L20.184,16.368 Z M25.408,17.282 L21.722,24.882 L29.094,24.882 Z"/></svg>',
    // charity — soup bowl with steam; use for soup kitchens, almshouses, charitable establishments; from icons/soup.svg
    charity:   '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 24 84 76" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M26.565,16.303c1.517,1.011,3.237,2.158,3.237,3.125c0,1.655-1.039,3.194-2.042,4.681c-1.043,1.548-2.122,3.148-2.122,5.033h4.164c0-0.612,0.716-1.676,1.411-2.706c1.224-1.817,2.75-4.079,2.75-7.008c0-3.195-2.821-5.077-5.088-6.588c-1.518-1.012-3.237-2.158-3.237-3.125c0-1.322,0.633-2.233,1.665-3.608C28.417,4.623,29.802,2.776,29.802,0h-4.164c0,1.322-0.633,2.233-1.666,3.608c-1.113,1.484-2.498,3.331-2.498,6.107C21.475,12.91,24.297,14.791,26.565,16.303z"/><path d="M40.443,16.303c1.516,1.011,3.234,2.158,3.234,3.125c0,1.655-1.036,3.194-2.039,4.681c-1.044,1.548-2.123,3.148-2.123,5.033h4.162c0-0.612,0.719-1.676,1.411-2.706c1.227-1.817,2.753-4.079,2.753-7.008c0-3.195-2.823-5.077-5.091-6.588c-1.516-1.012-3.235-2.158-3.235-3.125c0-1.322,0.633-2.233,1.664-3.608C42.293,4.623,43.677,2.776,43.677,0h-4.162c0,1.322-0.633,2.233-1.667,3.608c-1.112,1.484-2.498,3.331-2.498,6.107C35.352,12.91,38.174,14.791,40.443,16.303z"/><path d="M54.318,16.303c1.519,1.011,3.237,2.158,3.237,3.125c0,1.655-1.038,3.194-2.041,4.681c-1.043,1.548-2.123,3.148-2.123,5.033h4.164c0-0.612,0.717-1.676,1.411-2.706c1.226-1.817,2.751-4.079,2.751-7.008c0-3.195-2.821-5.077-5.09-6.588c-1.517-1.012-3.236-2.158-3.236-3.125c0-1.322,0.633-2.233,1.666-3.608C56.169,4.623,57.555,2.776,57.555,0h-4.164c0,1.322-0.633,2.233-1.664,3.608c-1.113,1.484-2.498,3.331-2.498,6.107C49.229,12.91,52.051,14.791,54.318,16.303z"/><path d="M72.462,25.957c-5.46,2.91-10.918,5.823-16.379,8.736h-42.24c0,10.281,6.927,17.408,15.263,20.97v1.231c0,0.767,0.621,1.388,1.388,1.388h22.203c0.768,0,1.389-0.621,1.389-1.388v-1.231c8.337-3.562,15.263-10.689,15.263-20.97h-4.427c3.213-1.715,6.427-3.427,9.641-5.142C76.932,28.288,74.831,24.694,72.462,25.957z"/></svg>',
    // camp — isosceles triangle with triangular door cutout; from icons/tent.svg
    camp:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 28" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12,1 L23,27 L1,27 Z M12,14 L18,27 L6,27 Z"/></svg>',
    // map — folding map icon; use on neighbor tabs that link to other interactive maps
    map:       '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14"/></svg>',
    // town — two-building village cluster; from data/icons/village.svg
    town:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 11 11" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M2.777,2.3.3,5.6a.272.272,0,0,0-.05.15A.25.25,0,0,0,.5,6H1V9.745A.255.255,0,0,0,1.255,10h2.49A.255.255,0,0,0,4,9.745H4V5.467A.253.253,0,0,1,4.064,5.3L5,4.5,3.2,2.316A.255.255,0,0,0,2.777,2.3ZM3,7H2V6H3ZM9.75,3h-.5A.25.25,0,0,0,9,3.25V5.2L7.658,4.126a.253.253,0,0,0-.316,0L5.1,5.926a.253.253,0,0,0-.095.2V9.747A.253.253,0,0,0,5.253,10H6.747A.253.253,0,0,0,7,9.747H7V8H8V9.747A.253.253,0,0,0,8.253,10H9.747A.253.253,0,0,0,10,9.747h0V3.25A.25.25,0,0,0,9.75,3ZM7,7H6V6H7ZM9,7H8V6H9Z"/></svg>',
    // arch_bridge — stone arch bridge; from data/icons/arch-bridge.svg
    arch_bridge: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M15 6C13.9 6 13 6.9 13 8L13 12L9.5 12L9.5 8C9.5 6.9 8.6 6 7.5 6C6.4 6 5.5 6.9 5.5 8L5.5 12L2 12L2 8C2 6.9 1.1 6 0 6L0 3L15 3L15 6Z"/></svg>',
    // arch_bridge_water — arch bridge over water; from data/icons/arch-bridge-water.svg
    arch_bridge_water: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M15 2L15 5C13.9 5 13 5.9 13 7L13 10.05C12.84 10.02 12.67 10 12.5 10C11.95 10 11.42 10.19 10.98 10.53L10.67 10.78C10.5 10.92 10.28 11 10.05 11L9.95 11C9.79 11 9.64 10.96 9.5 10.89L9.5 7C9.5 5.9 8.6 5 7.5 5C6.4 5 5.5 5.9 5.5 7L5.5 10.89C5.36 10.96 5.21 11 5.05 11L4.95 11C4.72 11 4.5 10.92 4.33 10.78L4.01 10.53C3.58 10.19 3.05 10 2.5 10C2.33 10 2.16 10.02 2 10.06L2 7C2 5.9 1.1 5 0 5L0 2L15 2ZM6.3 13.06L6.61 12.81C6.86 12.61 7.18 12.5 7.5 12.5C7.82 12.5 8.14 12.61 8.39 12.81L8.7 13.06C9.06 13.34 9.5 13.5 9.95 13.5L10.05 13.5C10.5 13.5 10.94 13.34 11.3 13.06L11.61 12.81C11.86 12.61 12.18 12.5 12.5 12.5C12.82 12.5 13.14 12.61 13.39 12.81L13.71 13.06C14.01 13.31 14.39 13.46 14.78 13.49L15 13.5L15 12L14.95 12C14.49 12 14.06 11.85 13.71 11.57L13.39 11.31C13.14 11.11 12.82 11 12.5 11C12.18 11 11.86 11.11 11.61 11.31L11.3 11.56C10.94 11.85 10.5 12 10.05 12L9.95 12C9.5 12 9.06 11.85 8.7 11.56L8.39 11.31C8.14 11.11 7.82 11 7.5 11C7.18 11 6.86 11.11 6.61 11.31L6.3 11.56C5.94 11.85 5.5 12 5.05 12L4.95 12C4.5 12 4.06 11.85 3.7 11.56L3.39 11.31C3.14 11.11 2.82 11 2.5 11C2.18 11 1.86 11.11 1.61 11.31L1.29 11.57C0.99 11.81 0.61 11.96 0.22 12L0 12L0 13.5L0.05 13.5C0.51 13.5 0.94 13.34 1.29 13.06L1.61 12.81C1.86 12.61 2.18 12.5 2.5 12.5C2.82 12.5 3.14 12.61 3.39 12.81L3.7 13.06C4.06 13.34 4.5 13.5 4.95 13.5L5.05 13.5C5.5 13.5 5.94 13.34 6.3 13.06Z"/></svg>',
    // fire — flame silhouette; from data/icons/fire-silhouette.svg
    fire:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="1em" height="1em" aria-hidden="true" fill="currentColor"><path d="m 98.59,51.16 c -4.23,0.92 -7.88,3.28 -9.59,7.35 -1.03,2.47 -2.47,8.85 -6.42,7.2 -1.89,-0.78 -1.86,-3.49 -1.64,-5.18 0.47,-3.47 2.03,-6.64 3.1,-9.94 1.1,-3.42 2.05,-6.86 2.73,-10.4 C 89.05,28.47 88.42,14.97 80.13,5.6 78.73,4 75.2,0.3 72.87,0.22 c -1.44,-0.04 -0.02,1.66 0.38,2.23 0.81,1.17 1.49,2.44 2.01,3.77 6.13,15.64 -8.98,27.55 -18.91,36.82 -4.76,4.45 -8.56,9.17 -11.98,14.68 -0.34,0.53 -1.09,2.31 -2.06,1.94 -1.15,-0.44 -1.27,-3.07 -1.63,-4.05 -0.68,-1.88 -1.73,-3.93 -3.08,-5.4 -2.61,-2.86 -6.26,-4.79 -10.21,-4.53 -0.15,0.01 -0.58,0.08 -1.11,0.2 -0.83,0.18 -3.05,0.47 -2.45,1.81 0.31,0.69 1.22,0.63 1.87,0.82 8.34,2.56 8.15,11.3 6.8,18.32 -2.44,12.78 -9.2,24.86 -4.4,38 5.66,15.49 23.38,25.16 39.46,22.5 4.39,-0.72 9.45,-2.14 13.39,-4.26 4.19,-2.26 8.78,-5.35 12.05,-8.83 4.21,-4.47 6.89,-10.2 7.68,-16.27 0.93,-7.02 -1.31,-13.64 -3.35,-20.27 -2.46,-8 -5.29,-21.06 4.93,-24.97 0.5,-0.2 1.5,-0.35 1.85,-0.88 1.3,-1.94 -4.94,-0.81 -5.52,-0.69 z"/></svg>',
    // fire_cutout — flame with evenodd inner cutout; from data/icons/fire-cutout.svg
    fire_cutout: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="1em" height="1em" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M 98.59,51.16 c -4.23,0.92 -7.88,3.28 -9.59,7.35 -1.03,2.47 -2.47,8.85 -6.42,7.2 -1.89,-0.78 -1.86,-3.49 -1.64,-5.18 0.47,-3.47 2.03,-6.64 3.1,-9.94 1.1,-3.42 2.05,-6.86 2.73,-10.4 C 89.05,28.47 88.42,14.97 80.13,5.6 78.73,4 75.2,0.3 72.87,0.22 c -1.44,-0.04 -0.02,1.66 0.38,2.23 0.81,1.17 1.49,2.44 2.01,3.77 6.13,15.64 -8.98,27.55 -18.91,36.82 -4.76,4.45 -8.56,9.17 -11.98,14.68 -0.34,0.53 -1.09,2.31 -2.06,1.94 -1.15,-0.44 -1.27,-3.07 -1.63,-4.05 -0.68,-1.88 -1.73,-3.93 -3.08,-5.4 -2.61,-2.86 -6.26,-4.79 -10.21,-4.53 -0.15,0.01 -0.58,0.08 -1.11,0.2 -0.83,0.18 -3.05,0.47 -2.45,1.81 0.31,0.69 1.22,0.63 1.87,0.82 8.34,2.56 8.15,11.3 6.8,18.32 -2.44,12.78 -9.2,24.86 -4.4,38 5.66,15.49 23.38,25.16 39.46,22.5 4.39,-0.72 9.45,-2.14 13.39,-4.26 4.19,-2.26 8.78,-5.35 12.05,-8.83 4.21,-4.47 6.89,-10.2 7.68,-16.27 0.93,-7.02 -1.31,-13.64 -3.35,-20.27 -2.46,-8 -5.29,-21.06 4.93,-24.97 0.5,-0.2 1.5,-0.35 1.85,-0.88 1.3,-1.94 -4.94,-0.81 -5.52,-0.69 z M 68.13,106.07 c 2.12,1.78 5.09,0.91 7.09,-0.61 1.07,-0.81 1.99,-1.85 2.59,-3.06 0.25,-0.52 0.54,-1.18 0.54,-1.77 0,-0.79 -0.47,-1.57 -0.27,-2.38 1.68,-0.33 3.76,4.5 3.97,5.62 1.68,8.83 -6.64,16.11 -14.67,17.52 -13.55,2.37 -21.34,-9.5 -19.78,-20.04 0.97,-6.56 5.37,-11.07 9.85,-15.57 3.71,-3.73 7.15,-6.93 8.35,-11.78 0.21,-0.86 0.16,-2.18 -0.09,-3.03 -0.21,-0.73 -0.61,-1.4 -0.63,-2.19 -0.06,-1.66 1.55,0.51 1.92,0.93 4.46,5.03 5.73,12.46 4.54,18.96 -0.77,4.2 -3.77,7.2 -4.82,11.22 -0.61,2.29 -0.55,4.52 1.41,6.18 z"/></svg>',
    // bolt — lightning bolt; from data/icons/bolt.svg
    bolt:      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29.313 37.121" width="1em" height="1em" fill="currentColor" aria-hidden="true"><polygon points="16.158 13.527 19.105 0 0 20.248 12.202 24.275 9.437 37.121 29.313 17.245 16.158 13.527"/></svg>',
    // cloud — cloud with sun; from data/icons/cloud.svg
    cloud:     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 39.17574 31.40546" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M4.94505,18.41146c2.35776-6.5948,4.19407-7.69515,11.05257-6.50146,3.23163-3.40957,6.9881-6.059,12.15287-3.77525,4.14328,1.832,5.88,5.20617,5.689,9.79346a35.23179,35.23179,0,0,1,3.20092,2.23131,7.18476,7.18476,0,0,1,1.60774,7.8128c-.99519,2.46773-2.88987,3.4469-5.51547,3.433-8.84054-.04681-17.68165.01626-26.52218-.03038C2.863,31.35517,1.28493,30.30165.41384,27.55443a6.92167,6.92167,0,0,1,2.458-7.96885A17.94828,17.94828,0,0,1,4.94505,18.41146Z"/><circle cx="12.14608" cy="4.3429" r="4.3429"/></svg>',
    // raindrops — rain drops; from data/icons/raindrops.svg
    raindrops: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 27.33762 29.50056" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M18.82551.593a89.95858,89.95858,0,0,1,7.99391,17.84441,7.866,7.866,0,0,1-3.37206,9.5918,7.82728,7.82728,0,0,1-9.34982-.159c-3.31621-2.38351-4.28964-5.69938-3.02753-9.7014A110.92668,110.92668,0,0,1,18.82551.593Z"/><path d="M4.28812,0C5.95469,3.85479,7.1783,6.35306,8.11289,8.95578c.69947,1.948.64609,4.0177-1.24862,5.37725a4.0978,4.0978,0,0,1-5.06049.00325,4.26318,4.26318,0,0,1-1.38152-5.331C1.38968,6.41836,2.58946,3.9189,4.28812,0Z"/></svg>',
  };

  const LOCATION_LABELS = {
    tavern:        'Tavern',
    inn:           'Inn',
    temple:        'Temple / Shrine',
    pagoda:        'Pagoda',
    castle:        'Castle / Manor',
    market:        'Market',
    guild:         'Guild / Trade',
    bank:          'Bank / Lending',
    gaming:        'Gaming House',
    shop:          'Shop',
    warehouse:     'Warehouse',
    school:        'School',
    residence:     'Residence',
    ruin:          'Ruin',
    landmark:      'Landmark',
    water:         'Water / River',
    forest:        'Forest',
    harbor:        'Harbor',
    gate:          'Gate',
    stable:        'Stable',
    farm:          'Farm',
    mountain:      'Mountain / Hills',
    mountain_cave: 'Mountain Cave',
    standing_stone: 'Standing Stone',
    mine:          'Mine / Quarry',
    hospital:      'Hospital',
    road:          'Road / Route',
    charity:       'Soup Kitchen / Almshouse',
    camp:          'Camp',
    map:           'Map',
    town:          'Town / Settlement',
    arch_bridge:       'Bridge',
    arch_bridge_water: 'Bridge',
    // palette-only entries (no location type key; available for future use)
    fire:          'Fire',
    fire_cutout:   'Fire',
    bolt:          'Lightning',
    cloud:         'Cloud',
    raindrops:     'Rain',
  };

  // ---- Location type aliases -----------------------------------------------
  // Maps alias strings → primary key in LOCATION_ICONS / LOCATION_LABELS.
  // Set "type" in location JSON to any alias; it resolves transparently.
  //
  // Aliases let you describe the icon by concept ("book", "read"), descriptor
  // ("note", "college"), or use case ("school", "alms") without duplicating SVG
  // entries. The primary key is always the canonical form used in data files.
  const LOCATION_ALIASES = {
    // school / book
    book:     'school',
    read:     'school',
    note:     'school',
    college:  'school',
    library:  'school',
    academy:  'school',
    // tavern
    pub:      'tavern',
    bar:      'tavern',
    alehouse: 'tavern',
    // inn
    lodge:    'inn',
    hostel:   'inn',
    // temple
    shrine:   'temple',
    chapel:   'temple',
    monastery: 'temple',
    church:   'temple',
    // castle
    keep:     'castle',
    manor:    'castle',
    fort:     'castle',
    fortress: 'castle',
    // mine
    cave:     'mine',
    quarry:   'mine',
    // mountain_cave
    cave_mountain: 'mountain_cave',
    // camp
    tent:     'camp',
    campsite: 'camp',
    // charity / soup kitchen
    alms:     'charity',
    soup:     'charity',
    kitchen:  'charity',
    almshouse: 'charity',
    // market
    bazaar:   'market',
    stall:    'market',
    // stable
    horse:    'stable',
    corral:   'stable',
    // farm
    homestead: 'farm',
    wheat: 'farm',
    // harbor
    dock:     'harbor',
    wharf:    'harbor',
    port:     'harbor',
    // gate
    entrance: 'gate',
    // ruin
    abandoned: 'ruin',
    // hospital
    infirmary: 'hospital',
    healer:   'hospital',
    // shop
    store:    'shop',
    merchant: 'shop',
    // guild
    trade:    'guild',
    // bank
    lender:   'bank',
    // warehouse
    storage:  'warehouse',
    depot:    'warehouse',
    // road
    route:    'road',
    trail:    'road',
    path:     'road',
    // landmark
    star: 'landmark',
    // standing_stone
    menhir: 'standing_stone',
    // town
    city:    'town',
    village: 'town',
    hamlet:  'town',
    // arch_bridge / arch_bridge_water
    bridge:          'arch_bridge',
    arches:          'arch_bridge',
    aqueduct:        'arch_bridge',
    bridge_water:    'arch_bridge_water',
    aqueduct_water:  'arch_bridge_water',
  };

  // Resolve a type string through LOCATION_ALIASES to its primary key.
  function resolveType(type) {
    if (!type) return type;
    return LOCATION_ALIASES[type] || type;
  }

  function typeIcon(type) {
    const key = resolveType(type);
    const svg = key && LOCATION_ICONS[key];
    if (!svg) return '<span class="loc-type-icon loc-type-icon--empty" aria-hidden="true"></span>';
    const label = LOCATION_LABELS[key] || key;
    return `<span class="loc-type-icon" title="${label}" aria-label="${label}">${svg}</span>`;
  }

  // ---- Drawer state machine -----------------------------------------------
  // States: 'closed' | 'grip' | 'open'
  // 'closed'  — no location selected yet; drawer and grip both hidden
  // 'grip'    — location was viewed then closed; grip tab is visible, drawer hidden
  // 'open'    — drawer is fully open; grip is hidden
  let drawerState = 'closed';

  // Track the last-opened drawer size (restored when re-opened from grip)
  // Mobile: height in px; Desktop: width in px.  null = use CSS default.
  let lastDrawerSize = null;

  // All loaded locations — populated in fetch .then(); used by renderText for {{id}} lookups.
  let allLocations = [];

  // The location currently shown in the drawer — used by lightbox click handlers.
  let currentLoc = null;

  // When true, suppresses automatic map panning on hash deep-links, popstate,
  // openLocationById, and loc-ref clicks. Defaults to true (suppressed).
  // Set config.no_auto_focus: false in the location JSON to allow auto-panning.
  // User-initiated pans (locations list clicks) are never suppressed.
  let noAutoFocus = true;

  // Toggle state for the drawer refocus button.
  // 'fit'     — next press resets to zoom-to-fit overview (default; also the only mode
  //             when noAutoFocus is false, since auto-pan already centered the view).
  // 'hotspot' — next press centers on the current location's hotspot. Only reachable
  //             when noAutoFocus is true; openDrawer() resets to this mode in that case.
  let focusBtnMode = 'fit';

  // SVG icons for the two refocus button states (inlined from data/icons/).
  const FOCUS_BTN_ICON_HOTSPOT =
    '<svg viewBox="0 0 100 100" width="16" height="16" fill="currentColor" aria-hidden="true">' +
      '<path d="M 54.5,15.5 C 35.5,15.5 20,31 20,50 20,69 35.5,84.5 54.5,84.5 73.5,84.5 89,69 89,50 89,31 73.5,15.5 54.5,15.5 Z m 0,66.5 c -17.7,0 -32,-14.3 -32,-32 0,-17.7 14.3,-32 32,-32 17.7,0 32,14.3 32,32 0,17.7 -14.3,32 -32,32 z"/>' +
      '<path d="M 54.5,25.5 C 41,25.5 30,36.5 30,50 30,63.5 41,74.5 54.5,74.5 68,74.5 79,63.5 79,50 79,36.5 68,25.5 54.5,25.5 Z m 0,46.5 c -12.2,0 -22,-9.9 -22,-22 0,-12.2 9.8,-22 22,-22 12.2,0 22,9.8 22,22 0,12.1 -9.8,22 -22,22 z"/>' +
      '<circle cx="54.5" cy="50" r="13.3"/>' +
    '</svg>';
  const FOCUS_BTN_ICON_FIT =
    '<svg viewBox="0 0 37.843 36.693" width="16" height="16" fill="currentColor" aria-hidden="true">' +
      '<polygon points="18.921 0 11.835 8.504 26.008 8.504 18.921 0"/>' +
      '<polygon points="0 18.425 8.504 25.512 8.504 11.339 0 18.425"/>' +
      '<polygon points="18.921 36.693 26.008 28.189 11.835 28.189 18.921 36.693"/>' +
      '<polygon points="37.843 18.425 29.339 11.339 29.339 25.512 37.843 18.425"/>' +
      '<rect x="16.813" y="7.937" width="4.217" height="20.976"/>' +
      '<rect x="8.433" y="16.320" width="20.976" height="4.209"/>' +
    '</svg>';

  function updateFocusBtn() {
    const btn = drawer.querySelector('.drawer-focus-btn');
    if (!btn) return;
    if (noAutoFocus && focusBtnMode === 'hotspot') {
      btn.setAttribute('aria-label', 'center map on this location');
      btn.setAttribute('title', 'center on map');
      btn.innerHTML = FOCUS_BTN_ICON_HOTSPOT;
    } else {
      btn.setAttribute('aria-label', 'Reset map to overview');
      btn.setAttribute('title', 'Reset overview');
      btn.innerHTML = FOCUS_BTN_ICON_FIT;
    }
  }
  updateFocusBtn(); // set initial icon before any location opens

  function isMobile() { return window.innerWidth < 900; }

  // ---- Panel open/close --------------------------------------------------

  let selectedRect = null; // the currently-highlighted SVG <rect>

  // ---- Lightbox state -------------------------------------------------------
  let lightboxEl   = null;
  let lightboxSrcs = [];
  let lightboxIdx  = 0;

  function openDrawer(loc, rectEl) {
    currentLoc = loc;
    // When no_auto_focus is active and the location is focusable, reset to 'hotspot'
    // so the user can manually center on it. If the location has no coords or no_scroll,
    // stay in 'fit' mode — there's nothing to center on.
    // Without no_auto_focus, always stay in 'fit' mode (auto-pan already ran).
    if (noAutoFocus && loc.coords && !loc.no_scroll) focusBtnMode = 'hotspot';
    updateFocusBtn();
    // Clear previous selection highlight
    if (selectedRect) selectedRect.classList.remove('hotspot-selected');
    selectedRect = rectEl || null;
    if (selectedRect) selectedRect.classList.add('hotspot-selected');

    // Populate content (always refresh — location may change)
    drawerTitle.innerHTML = typeIcon(loc.type) + esc(loc.name);
    drawerTitle.title = loc.name; // shown as native tooltip when ellipsis truncates in grip state
    let html = '';
    let first = true;
    function sec(label, bodyHtml, opts) {
      if (!bodyHtml) return;
      html += drawerSection(label, bodyHtml, Object.assign({ isFirst: first }, opts || {}));
      first = false;
    }

    // 0. Location image / carousel (optional)
    const imgBlock = renderImageBlock(loc);
    if (imgBlock) { html += imgBlock; first = false; }

    // 0a. Anchor debug widget — collapsed <details> immediately below the image.
    // Enabled globally via MAP_CONFIG.anchor_debug = true in the map HTML page.
    const anchorDebugEnabled = !!(window.MAP_CONFIG && window.MAP_CONFIG.anchor_debug);
    const imgs = loc.images || (loc.image ? [loc.image] : []);
    if (anchorDebugEnabled && imgs.length > 0) {
      const rows = imgs.map((img, i) => {
        const fname = img.src.split('/').pop();
        const cur   = img.anchor || 'center';
        return `<tr class="anchor-debug-row${i === 0 ? ' anchor-debug-row--active' : ''}" data-slide="${i}">` +
          `<td class="anchor-debug-fname" title="${esc(img.src)}">${esc(fname)}</td>` +
          `<td><select class="anchor-debug-sel" data-slide="${i}">${
            Object.keys(ANCHOR_POS).map(v =>
              `<option value="${v}"${v === cur ? ' selected' : ''}>${v}</option>`
            ).join('')
          }</select></td>` +
          `<td><button class="anchor-debug-copy" data-slide="${i}" aria-label="Copy JSON snippet" title="Copy JSON snippet">` +
            `<svg class="anchor-debug-copy-icon" viewBox="0 0 32 32" width="14" height="14" aria-hidden="true">` +
              `<path d="M28,10V28H10V10H28m0-2H10a2,2,0,0,0-2,2V28a2,2,0,0,0,2,2H28a2,2,0,0,0,2-2V10a2,2,0,0,0-2-2Z"/>` +
              `<path d="M4,18H2V4A2,2,0,0,1,4,2H18V4H4Z"/>` +
            `</svg>` +
          `</button></td>` +
          `</tr>`;
      }).join('');
      html += `<details class="anchor-debug">` +
        `<summary>Debug: Image Anchor</summary>` +
        `<div class="anchor-debug-body">` +
        `<p class="anchor-debug-hint">Adjust the anchor point for each carousel image to preview how it crops. Use the copy button on a row to grab a JSON snippet, then paste the <code>anchor</code> value into this map's JSON file.</p>` +
        `<table class="anchor-debug-table"><tbody>${rows}</tbody></table>` +
        `</div></details>`;
    }

    // 1. Description
    if (loc.desc) {
      sec('Description', `<p class="drawer-text">${renderText(loc.desc)}</p>`);
    }

    // 2. Known
    if (loc.known && loc.known.length) {
      sec('What you know', renderParas(loc.known));
    }

    // 3. Rumors — preset: list italic
    if (loc.rumors && loc.rumors.length) {
      sec('Rumors', renderParas(loc.rumors, true), { format: 'italic' });
    }

    // 4. History — preset: muted, collapsed
    if (loc.history && loc.history.length) {
      sec('History', renderParas(loc.history), { format: 'muted', collapsed: true });
    }

    // 5. Custom sections
    (loc.sections || []).forEach(s => {
      if (!s.label || !s.text) return;
      const formats = (s.format || '').split(' ').filter(Boolean);
      const forceList = formats.includes('list');
      sec(s.label, renderParas(s.text, forceList), {
        subtitle:  s.subtitle,
        icon:      s.icon,
        format:    s.format,
        collapsed: !!s.collapsed
      });
    });

    // 6. Connections — preset: links
    if (loc.connections && loc.connections.length) {
      const linksHtml = '<ul class="drawer-connections">' +
        loc.connections.map(c => `<li>${renderText(c)}</li>`).join('') +
        '</ul>';
      sec('See also', linksHtml);
    }

    // 7. Persons of Note
    if (loc.npcs && loc.npcs.length) {
      let npcsHtml = '';
      loc.npcs.forEach(n => {
        const roleHtml = n.role ? `<span class="drawer-npc-role">${esc(n.role)}</span>` : '';
        // Resolve href: explicit field → partyData key/label match → npcData name match
        // Set n.href = false in data to suppress auto-resolution (no link, plain text name).
        const pcMatch = partyData[n.name];
        const npcMatch = npcData[n.name];
        const href = n.href === false ? null : (n.href || (pcMatch && pcMatch.href) || (npcMatch && npcMatch.href) || null);
        const nameEl = href
          ? `<a class="drawer-npc-link" href="${esc(href)}">${esc(n.name)}</a>`
          : esc(n.name);

        // Portrait block — three paths:
        //   images[] + portraitStyle "wide" → full-width carousel (renderImageBlock)
        //   images[] (default / "mini")     → 56px slot mini-carousel
        //   no images[]                     → single img (portrait path or slug)
        let portraitHtml = '';
        const hasImages = n.images && n.images.length > 0;
        const isWide    = hasImages && n.portraitStyle === 'wide';
        const isMini    = hasImages && !isWide;

        if (isWide) {
          // Full-width carousel — reuses location carousel infrastructure.
          // Default anchor is "top" so portrait images favour the head region.
          portraitHtml = renderImageBlock({ images: n.images, name: n.name }, { defaultAnchor: 'top' })
            .replace('class="drawer-carousel"', 'class="drawer-carousel npc-carousel npc-carousel--wide"');
        } else if (isMini) {
          // Mini 56×56 slot carousel — prev/next arrows + dot pips overlaid on the portrait square
          const slides = n.images.map(img =>
            `<img class="npc-mini-carousel-img" src="${esc(img.src)}" alt="${esc(img.caption || n.name)}" loading="lazy" onerror="this.style.display='none'">`
          ).join('');
          const arrows = n.images.length > 1
            ? `<button class="npc-mini-prev" aria-label="Previous portrait">&#8249;</button>` +   //BUG (Feature): replace with SVG Chevron
              `<button class="npc-mini-next" aria-label="Next portrait">&#8250;</button>`         //BUG (Feature): replace with SVG Chevron
            : '';
          const dots = n.images.length > 1
            ? `<div class="npc-mini-dots">${n.images.map((_, i) =>
                `<span class="npc-mini-dot${i === 0 ? ' active' : ''}" data-index="${i}"></span>`
              ).join('')}</div>`
            : '';
          portraitHtml = `<div class="npc-mini-carousel" data-count="${n.images.length}" data-current="0">` +
            `<div class="npc-mini-track">${slides}</div>` +
            arrows + dots +
            `</div>`;
        } else {
          const slug = n.name.toLowerCase()
            .replace(/['']/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
          // Prefer explicit portrait field, then party member's known image, then slug path
          const imgSrc = n.portrait || (pcMatch ? pcMatch.img : null) || `../npc/${slug}.jpg`;
          const portraitClass = pcMatch ? 'drawer-npc-portrait drawer-npc-portrait--pc' : 'drawer-npc-portrait';
          const imgEl = `<img class="${portraitClass}" src="${imgSrc}" alt="Portrait of ${esc(n.name)}"
               width="56" height="56" loading="lazy"
               onerror="this.style.display='none'">`;
          portraitHtml = href
            ? `<a class="drawer-npc-portrait-link" href="${esc(href)}" tabindex="-1" aria-hidden="true">${imgEl}</a>`
            : imgEl;
        }

        npcsHtml += `<div class="drawer-npc${isWide ? ' drawer-npc--wide-carousel' : ''}">
          ${portraitHtml}
          <div class="drawer-npc-info">
            <span class="drawer-npc-name">${nameEl}${roleHtml}</span>
            <span class="drawer-npc-note">${renderText(n.note || '')}</span>
          </div>
        </div>`;
      });
      sec('Persons of Note', npcsHtml);
    }

    drawerBody.innerHTML = html;
    drawerScroll.scrollTop = 0;

    // Initialise NPC carousels to portraitIndex (default 0).
    // Wide carousels use carouselGoTo(); mini carousels use miniCarouselGoTo().
    if (loc.npcs && loc.npcs.length) {
      const wideEls = drawerBody.querySelectorAll('.npc-carousel--wide');
      const miniEls = drawerBody.querySelectorAll('.npc-mini-carousel');
      let wideIdx = 0, miniIdx = 0;
      loc.npcs.forEach(n => {
        if (!n.images || !n.images.length) return;
        const startAt = n.portraitIndex != null ? n.portraitIndex : 0;
        if (n.portraitStyle === 'wide') {
          const el = wideEls[wideIdx++];
          if (el) carouselGoTo(startAt, el);
        } else {
          const el = miniEls[miniIdx++];
          if (el) miniCarouselGoTo(startAt, el);
        }
      });
    }

    history.replaceState(null, '', '#location-' + loc.id);
    hidePopover();

    // Apply saved size from previous drag, or restore CSS default
    if (lastDrawerSize !== null) {
      if (isMobile()) drawer.style.height = lastDrawerSize + 'px';
      else            drawer.style.width  = lastDrawerSize + 'px';
    } else {
      drawer.style.height = '';
      drawer.style.width  = '';
    }

    drawer.hidden = false;
    drawer.removeAttribute('hidden');
    drawer.classList.remove('grip');
    requestAnimationFrame(() => {
      drawer.classList.add('open');
      drawer.querySelector('.drawer-close').focus();
    });
    drawerState = 'open';
    // backdrop not shown for drawer — only the loclist flyout dims the map
  }

  function closeDrawer() {
    if (drawerState === 'open') {
      // Clear any inline size set by drag so .grip CSS height:64px takes effect
      drawer.style.height = '';
      drawer.style.width  = '';
      // Collapse to grip: keep header visible at bottom/right edge
      // CSS .grip class rotates the icon from × to + automatically
      drawer.classList.remove('open');
      drawer.classList.add('grip');
      drawerState = 'grip';
      const btn = drawer.querySelector('.drawer-close');
      if (btn) btn.setAttribute('aria-label', 'Reopen location details');
    }
    // 'closed' or already 'grip' — no-op
    updateBackdrop();
  }

  function openLoclist() {
    loclist.hidden = false;
    loclist.removeAttribute('hidden');
    requestAnimationFrame(() => {
      loclist.classList.add('open');
      loclist.querySelector('.loclist-close').focus();
    });
    backdrop.classList.add('open');
    btnLocs.setAttribute('aria-expanded', 'true');
  }

  function closeLoclist() {
    loclist.classList.remove('open');
    btnLocs.setAttribute('aria-expanded', 'false');
    setTimeout(() => { loclist.hidden = true; }, 260); // matches CSS transition .25s
    updateBackdrop();
  }

  function closeAll() {
    closeDrawer();
    closeLoclist();
  }

  // ---- Grip state: + button reopens the drawer ----------------------------
  // In 'grip' state the drawer is collapsed to just its header (via .grip CSS class).
  // The ✕ close button becomes + to reopen. Clicking the header also reopens.
  // The #map-drawer-grip element is no longer used.

  function reopenDrawer() {
    if (drawerState !== 'grip') return;
    // Restore saved size or CSS default
    if (lastDrawerSize !== null) {
      if (isMobile()) drawer.style.height = lastDrawerSize + 'px';
      else            drawer.style.width  = lastDrawerSize + 'px';
    } else {
      drawer.style.height = '';
      drawer.style.width  = '';
    }
    drawer.classList.remove('grip');
    requestAnimationFrame(() => {
      drawer.classList.add('open');
      const btn = drawer.querySelector('.drawer-close');
      if (btn) { btn.setAttribute('aria-label', 'Close location details'); btn.focus(); }
    });
    // CSS removes .grip → icon rotates back to × automatically
    drawerState = 'open';
    // backdrop not shown for drawer
  }

  // ---- Drawer resize drag -------------------------------------------------
  // Mobile: .drawer-header (title bar) is the drag handle.
  // Desktop: .drawer-resize-handle (left edge strip) is the drag handle;
  //          .drawer-header also works as a secondary grab point.
  // Release below size floor OR flick in closing direction → closeDrawer().

  const resizeHandle  = drawer.querySelector('.drawer-resize-handle');
  const drawerHeader  = drawer.querySelector('.drawer-header');

  // Shared drag state
  let dragActive      = false;
  let dragStart       = 0, sizeAtDragStart = 0;
  let velHistory      = [];
  const VEL_WINDOW    = 80;    // ms rolling window for velocity
  const CLOSE_SIZE_H  = 100;   // px height floor → close (mobile)
  const CLOSE_SIZE_W  = 160;   // px width  floor → close (desktop)
  const CLOSE_VEL_H   = 0.6;  // px/ms downward flick → close (mobile)
  const CLOSE_VEL_W   = 0.6;  // px/ms rightward flick → close (desktop)

  function startResizeDrag(e, captureEl) {
    e.preventDefault();
    e.stopPropagation();
    dragActive = true;
    velHistory = [];
    captureEl.setPointerCapture(e.pointerId);
    if (isMobile()) {
      dragStart       = e.clientY;
      sizeAtDragStart = drawer.getBoundingClientRect().height;
      velHistory.push({ pos: e.clientY, t: e.timeStamp });
    } else {
      dragStart       = e.clientX;
      sizeAtDragStart = drawer.getBoundingClientRect().width;
      velHistory.push({ pos: e.clientX, t: e.timeStamp });
    }
  }

  function onResizeDragMove(e) {
    if (!dragActive) return;
    const MIN_H = 100, MAX_H = window.innerHeight - 80;
    const MIN_W = 160, MAX_W = Math.round(window.innerWidth * 0.6);
    if (isMobile()) {
      const newH = Math.min(MAX_H, Math.max(MIN_H, sizeAtDragStart - (e.clientY - dragStart)));
      drawer.style.height = newH + 'px';
      lastDrawerSize = newH;
      velHistory.push({ pos: e.clientY, t: e.timeStamp });
    } else {
      const newW = Math.min(MAX_W, Math.max(MIN_W, sizeAtDragStart - (e.clientX - dragStart)));
      drawer.style.width = newW + 'px';
      lastDrawerSize = newW;
      velHistory.push({ pos: e.clientX, t: e.timeStamp });
    }
    const cutoff = e.timeStamp - VEL_WINDOW;
    while (velHistory.length > 1 && velHistory[0].t < cutoff) velHistory.shift();
  }

  function finishResizeDrag() {
    if (!dragActive) return;
    dragActive = false;
    let velocity = 0;
    if (velHistory.length >= 2) {
      const first = velHistory[0], last = velHistory[velHistory.length - 1];
      const dt = last.t - first.t;
      if (dt > 0) velocity = (last.pos - first.pos) / dt;
    }
    const currentSize = isMobile()
      ? drawer.getBoundingClientRect().height
      : drawer.getBoundingClientRect().width;
    if (currentSize <= (isMobile() ? CLOSE_SIZE_H : CLOSE_SIZE_W) ||
        velocity >= (isMobile() ? CLOSE_VEL_H : CLOSE_VEL_W)) {
      drawer.style.height = '';
      drawer.style.width  = '';
      lastDrawerSize = null;
      closeDrawer();
    }
  }

  // Desktop: left-edge resize handle
  if (resizeHandle) {
    resizeHandle.addEventListener('pointerdown', e => {
      if (isMobile()) return; // handle is display:none on mobile but guard anyway
      startResizeDrag(e, resizeHandle);
    });
    resizeHandle.addEventListener('pointermove', onResizeDragMove, { passive: true });
    resizeHandle.addEventListener('pointerup',     finishResizeDrag);
    resizeHandle.addEventListener('pointercancel', finishResizeDrag);
  }

  if (drawerHeader) {
    let gripSwipeStartY = null;

    drawerHeader.addEventListener('pointerdown', e => {
      // Don't steal clicks on action buttons
      if (e.target.closest('.drawer-header-actions')) return;
      // In grip state: track start Y so pointerup can detect a swipe-up
      if (drawerState === 'grip') {
        if (isMobile()) gripSwipeStartY = e.clientY;
        return; // don't start a resize drag from grip state
      }
      // Desktop: resize handle is the dedicated drag target — skip header drag
      // to avoid two simultaneous pointer captures on the same pointer.
      if (!isMobile()) return;
      startResizeDrag(e, drawerHeader);
    });
    drawerHeader.addEventListener('pointermove', onResizeDragMove, { passive: true });
    drawerHeader.addEventListener('pointerup', e => {
      // Swipe-up on the grip strip → reopen (same as tap, but motion-based)
      if (drawerState === 'grip' && gripSwipeStartY !== null) {
        const dy = gripSwipeStartY - e.clientY; // positive = moved up
        gripSwipeStartY = null;
        if (dy > 20) { reopenDrawer(); return; }
        // Small movement = tap — click handler handles it
        return;
      }
      gripSwipeStartY = null;
      finishResizeDrag(e);
    });
    drawerHeader.addEventListener('pointercancel', e => {
      gripSwipeStartY = null;
      finishResizeDrag(e);
    });
    // Tap on header while in grip state → reopen
    drawerHeader.addEventListener('click', e => {
      if (e.target.closest('.drawer-header-actions')) return;
      if (drawerState === 'grip') reopenDrawer();
    });
  }

  // Hide backdrop when loclist is closed (drawer never shows backdrop)
  function updateBackdrop() {
    setTimeout(() => {
      if (!loclist.classList.contains('open')) {
        backdrop.classList.remove('open');
      }
    }, 260);
  }

  backdrop.addEventListener('click', closeAll);
  document.addEventListener('keydown', e => {
    // Lightbox keyboard navigation takes priority over drawer close
    if (lightboxEl && !lightboxEl.hidden) {
      if (e.key === 'Escape') { closeLightbox(); return; }
      if (e.key === 'ArrowLeft' && lightboxSrcs.length > 1) {
        lightboxIdx = (lightboxIdx - 1 + lightboxSrcs.length) % lightboxSrcs.length;
        lightboxShow(lightboxIdx);
      }
      if (e.key === 'ArrowRight' && lightboxSrcs.length > 1) {
        lightboxIdx = (lightboxIdx + 1) % lightboxSrcs.length;
        lightboxShow(lightboxIdx);
      }
      return;
    }
    if (e.key === 'Escape') closeAll();
  });
  // Use event delegation — drawer and loclist may be hidden at load time.
  // .drawer-close toggles between ✕ (close) and + (reopen) based on drawerState.
  document.addEventListener('click', e => {
    if (e.target.closest('.drawer-close')) {
      drawerState === 'grip' ? reopenDrawer() : closeDrawer();
    }
    if (e.target.closest('.loclist-close')) closeLoclist();
    if (e.target.closest('.drawer-locs-btn')) {
      if (loclist.classList.contains('open')) closeLoclist();
      else openLoclist();
    }
    if (e.target.closest('.drawer-focus-btn')) {
      if (noAutoFocus && focusBtnMode === 'hotspot' && currentLoc && currentLoc.coords && !currentLoc.no_scroll) {
        scrollToHotspot(currentLoc);
        focusBtnMode = 'fit';
      } else {
        zoomToFit();
        // Only offer to re-center if there's actually a focusable location open
        focusBtnMode = (noAutoFocus && currentLoc && currentLoc.coords && !currentLoc.no_scroll)
          ? 'hotspot' : 'fit';
      }
      updateFocusBtn();
    }
  });
  btnLocs.addEventListener('click', () => {
    if (loclist.classList.contains('open')) closeLoclist();
    else openLoclist();
  });

  // ---- Tooltip -----------------------------------------------------------

  function showTooltip(text, x, y, leftOf) {
    tooltip.innerHTML = text;
    tooltip.style.display = 'block';
    tooltip.style.top  = (y - 28) + 'px';
    if (leftOf) {
      // Position right edge to the left of cursor — measure after display:block
      const w = tooltip.offsetWidth || 80;
      tooltip.style.left = Math.max(4, x - w - 8) + 'px';
    } else {
      tooltip.style.left = (x + 14) + 'px';
    }
  }

  function hideTooltip() {
    tooltip.style.display = 'none';
  }

  // ---- PC reference popover ----------------------------------------------

  let popover = null; // created lazily on first use
  let popoverTarget = null; // the .pc-ref <a> currently shown

  // Blank portrait — inline SVG data URI, used when no portrait file exists.
  const BLANK_PORTRAIT = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" width="72" height="72">' +
      '<rect width="72" height="72" rx="4" fill="#d8cce8"/>' +
      '<circle cx="36" cy="26" r="13" fill="#9b82b0"/>' +
      '<ellipse cx="36" cy="62" rx="22" ry="16" fill="#9b82b0"/>' +
    '</svg>'
  );

  function ensurePopover() {
    if (popover) return popover;
    popover = document.createElement('div');
    popover.id = 'pc-popover';
    popover.setAttribute('role', 'tooltip');
    popover.innerHTML =
      '<img class="pc-popover-img" width="80" height="80" alt="">' +
      '<div class="pc-popover-body">' +
        '<span class="pc-popover-label"></span>' +
        '<span class="pc-popover-sub"></span>' +
        '<span class="pc-popover-domain"></span>' +
        '<a class="pc-popover-link">View character →</a>' +
      '</div>';
    document.body.appendChild(popover);

    // Keep popover open when mouse moves into it
    popover.addEventListener('mouseenter', () => { popover._pinned = true; });
    popover.addEventListener('mouseleave', () => { popover._pinned = false; hidePopover(); });
    return popover;
  }

  function showPopover(anchor) {
    const p = ensurePopover();
    popoverTarget = anchor;
    const img   = p.querySelector('.pc-popover-img');
    const label = p.querySelector('.pc-popover-label');
    const link  = p.querySelector('.pc-popover-link');
    img.src      = anchor.dataset.img;
    img.onerror  = () => { img.onerror = null; img.src = BLANK_PORTRAIT; };
    img.alt      = 'Portrait of ' + anchor.dataset.label;
    label.textContent = anchor.dataset.label;
    const sub = p.querySelector('.pc-popover-sub');
    if (anchor.dataset.sub) {
      sub.textContent = anchor.dataset.sub;
      sub.hidden = false;
    } else {
      sub.textContent = '';
      sub.hidden = true;
    }
    const resolvedHref = anchor.dataset.href || (anchor.href && anchor.href !== location.href + '#' ? anchor.href : null) || null;
    if (resolvedHref) {
      link.href = resolvedHref;
      link.hidden = false;
    } else {
      link.removeAttribute('href');
      link.hidden = true;
    }
    const isNpc  = anchor.classList.contains('npc-ref');
    const isGod  = anchor.classList.contains('god-ref');
    const domain = p.querySelector('.pc-popover-domain');
    if (!isGod && anchor.dataset.domain) {
      // legacy: domain used as sub before data-sub existed
      if (!anchor.dataset.sub) { sub.textContent = anchor.dataset.domain; sub.hidden = false; }
    }
    if (isGod && anchor.dataset.domain) {
      domain.textContent = anchor.dataset.domain;
      domain.hidden = false;
    } else {
      domain.textContent = '';
      domain.hidden = true;
    }
    if (isGod) {
      img.alt = 'Symbol of ' + anchor.dataset.label;
    }
    link.textContent = isNpc ? 'View NPC →' : (isGod ? 'View god →' : 'View character →');
    p.classList.toggle('npc-popover', isNpc);
    p.classList.toggle('god-popover', isGod);
    p._pinned = false;
    p.classList.add('visible');
    positionPopover(anchor);
  }

  function hidePopover() {
    if (!popover) return;
    if (popover._pinned) return;
    popover.classList.remove('visible');
    popoverTarget = null;
  }

  function positionPopover(anchor) {
    if (!popover) return;
    const anchorRect = anchor.getBoundingClientRect();
    const popW = popover.offsetWidth  || 220;
    const popH = popover.offsetHeight || 100;
    const vw   = window.innerWidth;
    const vh   = window.innerHeight;
    // Prefer above the anchor; fall back to below
    let top = anchorRect.top - popH - 8;
    if (top < 4) top = anchorRect.bottom + 8;
    // Align left edge with anchor, clamped inside viewport
    let left = anchorRect.left;
    left = Math.max(4, Math.min(left, vw - popW - 4));
    // Clamp top inside viewport too
    top = Math.max(4, Math.min(top, vh - popH - 4));
    popover.style.top  = top  + 'px';
    popover.style.left = left + 'px';
  }

  // ---- Neighbor-band popover + dropdown ------------------------------------
  // Mobile-only affordance for .neighbor-tab links.
  // Single entry in a band → popover (first tap preview; second tap navigates).
  // Multiple entries in a band → dropdown list.

  let neighborPopover   = null;
  let neighborDropdown  = null;
  let neighborPopoverTarget = null;

  function ensureNeighborPopover() {
    if (neighborPopover) return neighborPopover;
    neighborPopover = document.createElement('div');
    neighborPopover.id = 'neighbor-popover';
    neighborPopover.setAttribute('role', 'tooltip');
    neighborPopover.innerHTML =
      '<span class="neighbor-popover-dir"></span>' +
      '<span class="neighbor-popover-name"></span>' +
      '<a class="neighbor-popover-link">Go \u2192</a>';
    document.body.appendChild(neighborPopover);
    return neighborPopover;
  }

  function showNeighborPopover(tab) {
    const p = ensureNeighborPopover();
    neighborPopoverTarget = tab;
    p.querySelector('.neighbor-popover-dir').textContent = tab.dataset.dirLabel || '';
    const icon = tab.dataset.type ? typeIcon(tab.dataset.type) : '';
    p.querySelector('.neighbor-popover-name').innerHTML  = icon + esc(tab.dataset.label || '');

    const linkEl = p.querySelector('.neighbor-popover-link');
    if (tab.dataset.action === 'open-location') {
      // Button-style tab: "Open →" triggers the same open-location action
      linkEl.removeAttribute('href');
      linkEl.textContent = 'Open \u2192';
      linkEl.onclick = function (e) {
        e.stopPropagation();
        hideNeighborPopover();
        openLocationById(Number(tab.dataset.locationId));
      };
    } else {
      linkEl.href = tab.dataset.href || tab.href;
      linkEl.textContent = 'Go \u2192';
      linkEl.onclick = null;
    }

    p.classList.add('visible');
    // Position using same logic as positionPopover
    const anchorRect = tab.getBoundingClientRect();
    const popW = p.offsetWidth  || 180;
    const popH = p.offsetHeight || 80;
    const vw   = window.innerWidth;
    const vh   = window.innerHeight;
    let top  = anchorRect.top - popH - 8;
    if (top < 4) top = anchorRect.bottom + 8;
    let left = anchorRect.left;
    left = Math.max(4, Math.min(left, vw - popW - 4));
    top  = Math.max(4, Math.min(top,  vh - popH - 4));
    p.style.top  = top  + 'px';
    p.style.left = left + 'px';
  }

  function hideNeighborPopover() {
    if (!neighborPopover) return;
    neighborPopover.classList.remove('visible');
    neighborPopoverTarget = null;
  }

  function ensureNeighborDropdown() {
    if (neighborDropdown) return neighborDropdown;
    neighborDropdown = document.createElement('div');
    neighborDropdown.id = 'neighbor-dropdown';
    document.body.appendChild(neighborDropdown);
    // Close on outside click / touch
    document.addEventListener('click', e => {
      if (neighborDropdown.classList.contains('open') &&
          !neighborDropdown.contains(e.target) &&
          !e.target.closest('.neighbor-tab')) {
        neighborDropdown.classList.remove('open');
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') neighborDropdown.classList.remove('open');
    });
    return neighborDropdown;
  }

  // Build dropdown entries from either live .neighbor-tab elements (mobile)
  // or <template> data carriers (desktop multi-entry summary tabs).
  function collectBandEntries(band) {
    // Try <template> data carriers first (multi-entry desktop pattern)
    const templates = band ? Array.from(band.querySelectorAll('template')) : [];
    if (templates.length) return templates.map(t => t.dataset);
    // Fallback: direct .neighbor-tab elements (mobile, or single entry)
    const tabs = band ? Array.from(band.querySelectorAll('.neighbor-tab')) : [];
    return tabs.map(t => t.dataset);
  }

  function showNeighborDropdown(triggerEl, entries) {
    const d = ensureNeighborDropdown();
    d.innerHTML = '';
    if (entries[0] && entries[0].dirLabel) {
      const hd = document.createElement('div');
      hd.className = 'neighbor-dropdown-heading';
      hd.textContent = entries[0].dirLabel;
      d.appendChild(hd);
    }
    entries.forEach(entry => {
      const icon = entry.type ? typeIcon(entry.type) : '';
      const labelHtml = icon + esc(entry.label || '');
      if (entry.action === 'open-location') {
        const btn = document.createElement('button');
        btn.className = 'neighbor-dropdown-entry';
        btn.innerHTML = labelHtml;
        btn.addEventListener('click', () => {
          d.classList.remove('open');
          openLocationById(Number(entry.locationId));
        });
        d.appendChild(btn);
      } else {
        const a = document.createElement('a');
        a.className = 'neighbor-dropdown-entry';
        a.href      = entry.href || '';
        a.innerHTML = labelHtml;
        d.appendChild(a);
      }
    });
    d.classList.add('open');
    const r = triggerEl.getBoundingClientRect();
    const dW = d.offsetWidth || 200;
    let left = Math.max(4, Math.min(r.left, window.innerWidth - dW - 4));
    d.style.top  = r.bottom + 'px';
    d.style.left = left + 'px';
  }

  // Helper: find a location by id and open its drawer + scroll to it.
  function openLocationById(id) {
    const loc = allLocations.find(l => l.id === id);
    if (!loc) return;
    if (!noAutoFocus) scrollToHotspot(loc);
    openDrawer(loc, null);
  }

  // Delegated click handler — desktop neighbor-tab interactions.
  viewport.addEventListener('click', e => {
    const tab = e.target.closest('.neighbor-tab');
    if (!tab) return;

    if (tab.classList.contains('neighbor-tab--multi')) {
      // Summary tab for a multi-entry band → open dropdown
      e.preventDefault();
      const band = tab.closest('[class^="map-band-"]');
      showNeighborDropdown(tab, collectBandEntries(band));
      return;
    }

    if (tab.dataset.action === 'open-location') {
      e.preventDefault();
      openLocationById(Number(tab.dataset.locationId));
    }
    // Plain <a> tabs navigate via their href naturally
  });

  // Hover tooltip for neighbor tabs — fires for mouse and pen, skips touch.
  // Shows the destination label (data-label) so the user knows where they're
  // going even when the text label is hidden (e.g. narrow viewport).
  // BUG: Tooltip doesn't move with mouse
  viewport.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const tab = e.target.closest('.neighbor-tab');
    if (!tab) return;
    const text = tab.dataset.label || tab.dataset.dirLabel || '';
    if (!text) return;
    const icon = tab.dataset.type ? typeIcon(tab.dataset.type) : '';
    // getBoundingClientRect gives viewport-relative coords — same space showTooltip uses
    const r = tab.getBoundingClientRect();
    showTooltip(icon + esc(text), r.left + r.width / 2, r.top + r.height / 2, false);
  });
  viewport.addEventListener('pointerout', e => {
    if (e.pointerType === 'touch') return;
    const tab = e.target.closest('.neighbor-tab');
    if (!tab) return;
    // Only hide if we've actually left the tab (not moved to a child)
    if (!tab.contains(e.relatedTarget)) hideTooltip();
  });

  // Delegated touchend on the viewport for neighbor-tab taps (mobile only).
  // Uses touchend (not click) so we can preview before navigating, matching
  // the .pc-ref first-tap → second-tap → navigate pattern.
  viewport.addEventListener('touchend', e => {
    const tab = e.target.closest('.neighbor-tab');
    if (!tab || !isMobile()) return;

    const band = tab.closest('[class^="map-band-"]');

    if (tab.classList.contains('neighbor-tab--multi')) {
      // Summary multi tab on mobile → dropdown immediately
      e.preventDefault();
      hideNeighborPopover();
      showNeighborDropdown(tab, collectBandEntries(band));
    } else if (tab.dataset.action === 'open-location') {
      // open-location button tab → popover first tap, open on second tap
      if (neighborPopoverTarget !== tab) {
        e.preventDefault();
        hideNeighborPopover();
        showNeighborPopover(tab);
      } else {
        // second tap: execute open-location action
        e.preventDefault();
        hideNeighborPopover();
        openLocationById(Number(tab.dataset.locationId));
      }
    } else {
      // Single-entry link tab → popover first tap, navigate on second
      if (neighborPopoverTarget !== tab) {
        e.preventDefault();
        hideNeighborPopover();
        showNeighborPopover(tab);
      }
      // second tap: let default href navigate
    }
  }, { passive: false });

  // Tap outside neighbor popover dismisses it
  document.addEventListener('touchend', e => {
    if (!neighborPopover || !neighborPopover.classList.contains('visible')) return;
    if (!neighborPopover.contains(e.target) && !e.target.closest('.neighbor-tab')) {
      hideNeighborPopover();
    }
  });

  // ---- Lightbox -----------------------------------------------------------

  function ensureLightbox() {
    if (lightboxEl) return;
    lightboxEl = document.createElement('div');
    lightboxEl.id = 'map-lightbox';
    lightboxEl.setAttribute('role', 'dialog');
    lightboxEl.setAttribute('aria-modal', 'true');
    lightboxEl.setAttribute('aria-label', 'Full image');
    lightboxEl.hidden = true;
    lightboxEl.innerHTML =
      '<button class="lightbox-close" aria-label="Close">' +
        '<svg class="lightbox-close-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
          '<rect x="7" y="1" width="2" height="14" rx="1" transform="rotate(45 8 8)"/>' +
          '<rect x="1" y="7" width="14" height="2" rx="1" transform="rotate(45 8 8)"/>' +
        '</svg>' +
      '</button>' +
      '<figure class="lightbox-figure">' +
        '<img class="lightbox-img" src="" alt="">' +
        '<figcaption class="lightbox-caption"></figcaption>' +
      '</figure>';
    document.body.appendChild(lightboxEl);
    lightboxEl.addEventListener('click', e => {
      if (!e.target.closest('.lightbox-figure') || e.target.closest('.lightbox-close')) {
        closeLightbox();
      }
    });
  }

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
    const item    = lightboxSrcs[idx];
    const src     = typeof item === 'string' ? item : item.src;
    const caption = typeof item === 'string' ? '' : (item.caption || '');
    lightboxEl.querySelector('.lightbox-img').src = src;
    lightboxEl.querySelector('.lightbox-img').alt = caption;
    const cap = lightboxEl.querySelector('.lightbox-caption');
    cap.textContent = caption;
    cap.hidden = !caption;
  }

  function closeLightbox() {
    if (!lightboxEl) return;
    lightboxEl.hidden = true;
    document.body.classList.remove('lightbox-open');
  }

  // Event delegation — wired once onto drawerBody after each innerHTML set
  // (drawerBody itself persists; its children are replaced per location)
  drawerBody.addEventListener('mouseenter', e => {
    const a = e.target.closest('.pc-ref, .npc-ref, .god-ref');
    if (a) showPopover(a);
  }, true);
  drawerBody.addEventListener('mouseleave', e => {
    const a = e.target.closest('.pc-ref, .npc-ref, .god-ref');
    if (a) setTimeout(hidePopover, 80);
  }, true);
  drawerBody.addEventListener('focus', e => {
    const a = e.target.closest('.pc-ref, .npc-ref, .god-ref');
    if (a) showPopover(a);
  }, true);
  drawerBody.addEventListener('blur', e => {
    const a = e.target.closest('.pc-ref, .npc-ref, .god-ref');
    if (a) setTimeout(hidePopover, 80);
  }, true);
  // Mobile: first tap shows popover; popover link navigates on second tap
  drawerBody.addEventListener('touchend', e => {
    const a = e.target.closest('.pc-ref, .npc-ref, .god-ref');
    if (!a) return;
    if (popoverTarget !== a) {
      e.preventDefault();
      showPopover(a);
    }
    // second tap: let the default href navigate
  }, { passive: false });
  // Tap outside popover on mobile hides it
  document.addEventListener('touchend', e => {
    if (!popover || !popover.classList.contains('visible')) return;
    if (!popover.contains(e.target) && !e.target.closest('.pc-ref, .npc-ref, .god-ref')) {
      hidePopover();
    }
  });

  // Carousel prev/next/dot + lightbox — event delegation on drawerBody
  drawerBody.addEventListener('click', e => {
    // Lightbox: expand button (checked first so it fires before image-click below)
    if (e.target.closest('.expand-btn')) {
      const carousel = e.target.closest('.drawer-carousel');
      const idx = carousel ? +carousel.dataset.current : 0;
      const imgs = currentLoc.images || (currentLoc.image ? [currentLoc.image] : []);
      openLightbox(imgs, idx);
      return;
    }
    // Carousel controls (must come before image-click guard)
    if (e.target.closest('.carousel-prev')) {
      carouselStep(-1, e.target.closest('.drawer-carousel')); return;
    }
    if (e.target.closest('.carousel-next')) {
      carouselStep(+1, e.target.closest('.drawer-carousel')); return;
    }
    const dot = e.target.closest('.carousel-dot');
    if (dot) {
      carouselGoTo(+dot.dataset.index, dot.closest('.drawer-carousel')); return;
    }
    // Mini NPC portrait carousel controls
    if (e.target.closest('.npc-mini-prev')) {
      miniCarouselStep(-1, e.target.closest('.npc-mini-carousel')); return;
    }
    if (e.target.closest('.npc-mini-next')) {
      miniCarouselStep(+1, e.target.closest('.npc-mini-carousel')); return;
    }
    const miniDot = e.target.closest('.npc-mini-dot');
    if (miniDot) {
      miniCarouselGoTo(+miniDot.dataset.index, miniDot.closest('.npc-mini-carousel')); return;
    }
    // Lightbox: direct click on image (desktop; cursor signals this)
    if (e.target.closest('.drawer-image') || e.target.closest('.drawer-carousel-slide img')) {
      const carousel = e.target.closest('.drawer-carousel');
      const idx = carousel ? +carousel.dataset.current : 0;
      const imgs = currentLoc.images || (currentLoc.image ? [currentLoc.image] : []);
      openLightbox(imgs, idx);
      return;
    }
  });

  // Carousel swipe — horizontal only; vertical falls through to drawer resize
  drawerBody.addEventListener('pointerdown', e => {
    const carousel = e.target.closest('.drawer-carousel');
    if (!carousel) return;
    const startX = e.clientX, startY = e.clientY;
    let decided = false;

    function onMove(ev) {
      if (decided) return;
      const dx = ev.clientX - startX, dy = ev.clientY - startY;
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; // too small to decide
      decided = true;
      cleanup();
      if (Math.abs(dx) > Math.abs(dy)) {
        // Horizontal swipe — consume it
        ev.stopPropagation();
        carouselStep(dx < 0 ? +1 : -1, carousel);
      }
      // Vertical — do nothing, let drawer resize handler take over
    }

    function cleanup() {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup',   cleanup);
      document.removeEventListener('pointercancel', cleanup);
    }

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerup',   cleanup, { once: true });
    document.addEventListener('pointercancel', cleanup, { once: true });
  });

  // Collapsed section toggle — event delegation on drawerBody
  drawerBody.addEventListener('click', e => {
    // Collapsed section toggle — fires on the ▶ button OR anywhere on the label row
    const btn = e.target.closest('.drawer-section-toggle')
      || (e.target.closest('.drawer-label') && !e.target.closest('.drawer-section-toggle') && e.target.closest('[data-collapse]') && e.target.closest('[data-collapse]').querySelector('.drawer-section-toggle'));
    if (btn) {
      const targetId = btn.getAttribute('aria-controls');
      const body = document.getElementById(targetId);
      if (!body) return;
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      btn.setAttribute('aria-label', (expanded ? 'Show ' : 'Hide ') + (btn.closest('.drawer-section').querySelector('.drawer-label').textContent.trim()));
      body.hidden = expanded;
      btn.style.transform = expanded ? '' : 'rotate(90deg)';
      return;
    }

    // Same-map loc-ref link — intercept to pan + open drawer instead of native anchor.
    // Uses pushState so the back button returns to the previous location.
    const a = e.target.closest('a.loc-ref:not(.loc-ref-external)');
    if (a) {
      e.preventDefault();
      const hash = a.getAttribute('href'); // e.g. "#location-11"
      const idNum = parseInt((hash || '').replace('#location-', ''), 10);
      if (isNaN(idNum)) return;
      const loc = allLocations.find(l => l.id === idNum);
      if (!loc) return;
      const rect = document.querySelector(`[data-id="${idNum}"]`);
      // Push a new history entry so back/forward works
      history.pushState(null, '', '#location-' + idNum);
      if (loc.coords) {
        if (!noAutoFocus) scrollToHotspot(loc);
        if (hasData(loc)) setTimeout(() => openDrawer(loc, rect), 150);
      } else {
        if (hasData(loc)) openDrawer(loc, null);
      }
    }
  });

  // Anchor debug — click a row (or change its select) to jump carousel to that slide
  drawerBody.addEventListener('click', e => {
    const row = e.target.closest('.anchor-debug-row');
    if (!row || e.target.closest('.anchor-debug-copy')) return; // copy btn handled separately
    const carousel = drawerBody.querySelector('.drawer-carousel');
    if (!carousel) return;
    carouselGoTo(+row.dataset.slide, carousel);
  });

  // Anchor debug — live preview: change a per-slide select → jump to slide + update object-position
  drawerBody.addEventListener('change', e => {
    const sel = e.target.closest('.anchor-debug-sel');
    if (!sel) return;
    const slideIdx = +sel.dataset.slide;
    const carousel = drawerBody.querySelector('.drawer-carousel');
    if (!carousel) return;
    carouselGoTo(slideIdx, carousel);
    const slides = carousel.querySelectorAll('.drawer-carousel-slide img');
    const img = slides[slideIdx];
    if (!img) return;
    const pos = ANCHOR_POS[sel.value] || 'center center';
    img.style.objectPosition = pos;
  });

  // Anchor debug — copy button: write a JSON snippet for the slide to the clipboard
  drawerBody.addEventListener('click', e => {
    const btn = e.target.closest('.anchor-debug-copy');
    if (!btn) return;
    const slideIdx = +btn.dataset.slide;
    const imgs = currentLoc.images || (currentLoc.image ? [currentLoc.image] : []);
    const img  = imgs[slideIdx];
    if (!img) return;
    const row = drawerBody.querySelector(`.anchor-debug-sel[data-slide="${slideIdx}"]`);
    const anchorVal = row ? row.value : (img.anchor || 'center');
    const dataFile = (window.MAP_CONFIG.dataUrl || '').split('/').pop();
    const snippet = JSON.stringify({
      _file: dataFile,
      _location: currentLoc.id + ' — ' + currentLoc.name,
      src: img.src,
      caption: img.caption || '',
      anchor: anchorVal
    }, null, 2);
    const COPY_SVG =
      `<svg class="anchor-debug-copy-icon" viewBox="0 0 32 32" width="14" height="14" aria-hidden="true">` +
        `<path d="M28,10V28H10V10H28m0-2H10a2,2,0,0,0-2,2V28a2,2,0,0,0,2,2H28a2,2,0,0,0,2-2V10a2,2,0,0,0-2-2Z"/>` +
        `<path d="M4,18H2V4A2,2,0,0,1,4,2H18V4H4Z"/>` +
      `</svg>`;
    function onCopied(ok) {
      if (ok) {
        btn.innerHTML = `<svg class="anchor-debug-copy-icon anchor-debug-copy-icon--ok" viewBox="0 0 32 32" width="14" height="14" aria-hidden="true"><path d="M13 24L4 15l1.4-1.4 7.6 7.6L26.6 8 28 9.4z"/></svg>`;
        showTooltip('Copied!', e.clientX, e.clientY, true);
      } else {
        btn.innerHTML = `<svg class="anchor-debug-copy-icon anchor-debug-copy-icon--err" viewBox="0 0 32 32" width="14" height="14" aria-hidden="true"><polygon points="17.4141 16 24 9.4141 22.5859 8 16 14.5859 9.4143 8 8 9.4141 14.5859 16 8 22.5859 9.4143 24 16 17.4141 22.5859 24 24 22.5859 17.4141 16"/></svg>`;
        showTooltip('Failed to copy', e.clientX, e.clientY, true);
      }
      setTimeout(() => { btn.innerHTML = COPY_SVG; hideTooltip(); }, 1500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(snippet).then(() => onCopied(true)).catch(() => onCopied(false));
    } else {
      // Fallback for file:// and non-secure contexts
      try {
        const ta = document.createElement('textarea');
        ta.value = snippet;
        ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        onCopied(document.execCommand('copy'));
        document.body.removeChild(ta);
      } catch (_) { onCopied(false); }
    }
  });

  // ---- Image / carousel rendering ----------------------------------------

  // Shared expand-to-lightbox button SVG
  const EXPAND_BTN =
    `<button class="expand-btn" aria-label="View full image" tabindex="-1">` +
    `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">` +
    `<path d="M1 5V1h4"/><path d="M11 1h4v4"/><path d="M15 11v4h-4"/><path d="M5 15H1v-4"/>` +
    `</svg></button>`;

  // Anchor value → CSS object-position
  const ANCHOR_POS = {
    'center':       'center center',
    'left':         'left center',
    'right':        'right center',
    'top':          'center top',
    'bottom':       'center bottom',
    'top-left':     'left top',
    'top-right':    'right top',
    'bottom-left':  'left bottom',
    'bottom-right': 'right bottom',
  };

  function anchorStyle(item, defaultAnchor) {
    if (Array.isArray(item.anchor)) return 'object-position:center center';
    const pos = ANCHOR_POS[item.anchor] || ANCHOR_POS[defaultAnchor] || 'center center';
    return `object-position:${pos}`;
  }

  function renderImageBlock(loc, opts) {
    // images[] takes precedence over singular image; normalise to array
    const imgs = loc.images || (loc.image ? [loc.image] : []);
    if (imgs.length === 0) return '';
    const defaultAnchor = (opts && opts.defaultAnchor) || null;

    // Single-image: same carousel container but no chevrons or dots
    // Multi-image: full carousel with chevrons and dots
    const slides = imgs.map(img => {
      const capHtml = img.caption ? `<figcaption class="drawer-image-caption">${esc(img.caption)}</figcaption>` : '';
      return `<figure class="drawer-carousel-slide"><img data-lightbox src="${esc(img.src)}" alt="${esc(img.caption || loc.name)}" loading="lazy" style="${anchorStyle(img, defaultAnchor)}">${EXPAND_BTN}${capHtml}</figure>`;
    }).join('');
    const chevrons = imgs.length > 1
      ? `<button class="carousel-prev" aria-label="Previous image"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="10,2 4,8 10,14"/></svg></button>` +
        `<button class="carousel-next" aria-label="Next image"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6,2 12,8 6,14"/></svg></button>`
      : '';
    const dots = imgs.length > 1
      ? `<div class="carousel-dots">${imgs.map((_, i) =>
          `<span class="carousel-dot${i === 0 ? ' active' : ''}" data-index="${i}"></span>`
        ).join('')}</div>`
      : '';
    return `<div class="drawer-carousel" data-count="${imgs.length}" data-current="0">` +
      `<div class="drawer-carousel-track">${slides}</div>` +
      chevrons + dots +
      `</div>`;
  }

  function carouselStep(dir, el) {
    const count   = +el.dataset.count;
    const current = +el.dataset.current;
    carouselGoTo((current + dir + count) % count, el);
  }

  function carouselGoTo(idx, el) {
    el.dataset.current = idx;
    el.querySelector('.drawer-carousel-track').style.transform = `translateX(-${idx * 100}%)`;
    el.querySelectorAll('.carousel-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
    // Sync anchor debug row highlight
    drawerBody.querySelectorAll('.anchor-debug-row').forEach((r, i) => r.classList.toggle('anchor-debug-row--active', i === idx));
  }

  function miniCarouselStep(dir, el) {
    const count   = +el.dataset.count;
    const current = +el.dataset.current;
    miniCarouselGoTo((current + dir + count) % count, el);
  }

  function miniCarouselGoTo(idx, el) {
    el.dataset.current = idx;
    el.querySelector('.npc-mini-track').style.transform = `translateX(-${idx * 100}%)`;
    el.querySelectorAll('.npc-mini-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
  }

  // ---- Helpers -----------------------------------------------------------

  function esc(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---- Backwards-compat normalization -------------------------------------
  // Translate old field names / shapes to the current schema on load.
  // Safe to call repeatedly; new-format entries are unaffected.
  function normalizeLoc(loc) {
    // coords: flat x1/y1/x2/y2 → array
    if (!loc.coords && (loc.x1 !== undefined)) {
      loc.coords = [loc.x1, loc.y1, loc.x2, loc.y2];
    }
    // known: what_you_know string/array → known array
    if (loc.known === undefined && loc.what_you_know !== undefined) {
      loc.known = loc.what_you_know;
    }
    // coerce string fields to arrays
    ['known', 'rumors', 'history', 'connections'].forEach(f => {
      if (typeof loc[f] === 'string') loc[f] = loc[f] ? [loc[f]] : [];
      if (!Array.isArray(loc[f])) loc[f] = [];
    });
    // sections default
    if (!Array.isArray(loc.sections)) loc.sections = [];
    // npcs default
    if (!Array.isArray(loc.npcs)) loc.npcs = [];
    // desc: coerce array → joined string for single-para compat
    if (Array.isArray(loc.desc)) loc.desc = loc.desc.join(' ');
    // merge gm + dm (dm overrides)
    const gm = Object.assign({}, loc.gm || {}, loc.dm || {});
    loc._gm = gm;
    return loc;
  }

  // D&D class names — mirrors DND_CLASS_NAMES in scripts/npc_utils.py.
  // Used to parse the short subheading from a kind string.
  const DND_CLASSES = new Set([
    'Barbarian','Bard','Cleric','Druid','Fighter','Monk',
    'Paladin','Ranger','Rogue','Sorcerer','Warlock','Wizard','Artificer',
  ]);

  // Derive short subheading from a kind string: "Race Class" only.
  // "Goliath Warlock · Archfey Patron"       → "Goliath Warlock"
  // "Dragonborn Cleric of Olidammara · ..."  → "Dragonborn Cleric"
  // "Human Bard"                             → "Human Bard"
  function kindShort(kind) {
    if (!kind) return '';
    const base  = kind.split(' · ')[0];           // drop " · Subclass" suffix
    const words = base.split(/\s+/);
    const ci    = words.findIndex(w => DND_CLASSES.has(w));
    if (ci > 0) return words.slice(0, ci + 1).join(' '); // race(s) + class
    if (ci === 0) return words[0];                // class only, no race word
    return words.slice(0, 2).join(' ');           // fallback: first two words
  }

  // ---- renderText ---------------------------------------------------------
  // Processes inline markup in a string:
  //   [[Key]] / [[Key|display]]  — party member links
  //   **text**                   — bold
  //   *text*                     — italic (not inside **)
  //   __text__                   — underline
  //   ~~text~~                   — strikethrough
  //   `text`                     — monospace
  //   [label](url)               — hyperlink (new tab)
  // Unrecognised [[Key]] falls back to plain escaped display text.
  function renderText(str) {
    if (!str) return '';
    // Combined token regex — order matters: longer/specific patterns first
    const TOKEN = /\[\[([^\]]+)\]\]|\{\{([^}]+)\}\}|\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)|\*([^*]+)\*/g;
    let result = '';
    let last = 0;
    let m;
    while ((m = TOKEN.exec(str)) !== null) {
      result += esc(str.slice(last, m.index));
      if (m[1] !== undefined) {
        // [[Key]] or [[Key|display]]
        const inner = m[1];
        const pipe  = inner.indexOf('|');
        const key   = pipe === -1 ? inner.trim() : inner.slice(0, pipe).trim();
        const display = pipe === -1 ? key : inner.slice(pipe + 1).trim();
        // partyData is a flat alias→entry map populated from party-data.json.
        // Unknown keys render as plain escaped text (brackets stripped).
        const pc = partyData[key];
        if (pc) {
          const pcSub = pc.kind ? ` data-sub="${esc(kindShort(pc.kind))}"` : '';
          result += `<a class="pc-ref" href="${esc(pc.href)}" data-img="${esc(pc.img)}" data-label="${esc(pc.label)}"${pcSub}>${esc(display)}</a>`;
        } else {
          result += esc(display);
        }
      } else if (m[2] !== undefined) {
        // {{id}}, {{id|display}}, {{mapslug:id|display}}, or {{npc:Name}} / {{npc:Name|display}}
        const inner = m[2];
        const colon = inner.indexOf(':');
        if (colon !== -1) {
          const prefix  = inner.slice(0, colon).trim();
          const rest    = inner.slice(colon + 1);
          const pipe    = rest.indexOf('|');
          const restId  = pipe === -1 ? rest.trim() : rest.slice(0, pipe).trim();
          const restDis = pipe === -1 ? restId      : rest.slice(pipe + 1).trim();

          if (prefix === 'npc') {
            // {{npc:Name}} or {{npc:Name|display}} — inline NPC reference with portrait popover
            // npcData is a flat alias→entry map from npcs-data.json; falls back to JS tables.
            const name    = restId;
            const display = restDis;
            const npc     = npcData[name] || null;
            const href    = (npc && npc.href) || null;
            const slug    = name.toLowerCase().replace(/['']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
            const img     = (npc && npc.portrait) || NPC_IMGS[name] || `../npc/${slug}.jpg`;
            const npcKind = (npc && npc.kind) ? ` data-sub="${esc(kindShort(npc.kind))}"` : '';
            const attrs   = `data-img="${esc(img)}" data-label="${esc(name)}"${npcKind}` + (href ? ` data-href="${esc(href)}"` : '');
            result += href
              ? `<a class="npc-ref" href="${esc(href)}" ${attrs}>${esc(display)}</a>`
              : `<span class="npc-ref" tabindex="0" ${attrs}>${esc(display)}</span>`;
          } else if (prefix === 'god') {
            // {{god:Name}} or {{god:Name|display}} — inline god reference with symbol popover
            // godData is a flat alias→entry map from gods-data.json.
            const name    = restId;
            const display = restDis;
            const gd      = godData[name] || {};
            const href    = gd.href || null;
            // Slug: prefer from href (handles aliases like "St. Cuthbert" → "cuthbert"),
            // fall back to slugifying the name.
            const slug    = href ? href.replace(/^.*#/, '') : name.toLowerCase().replace(/['']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
            const img     = gd.symbol || `../gods/${slug}.svg`;
            const domain  = gd.domain || '';
            const attrs   = `data-img="${esc(img)}" data-label="${esc(name)}" data-domain="${esc(domain)}"` + (href ? ` data-href="${esc(href)}"` : '');
            result += href
              ? `<a class="god-ref" href="${esc(href)}" ${attrs}>${esc(display)}</a>`
              : `<span class="god-ref" tabindex="0" ${attrs}>${esc(display)}</span>`;
          } else {
            // Cross-map: {{mapslug:token|display}}
            // Resolves slug or numeric id via locationIndex; falls back to numeric hash.
            if (pipe !== -1) {
              const mapEntry = (locationIndex[prefix] || {})[restId];
              const targetId = mapEntry ? mapEntry.id : restId;
              result += `<a class="loc-ref loc-ref-external" href="map-${esc(prefix)}.html#location-${esc(String(targetId))}">${esc(restDis)}</a>`;
            } else {
              result += esc(inner); // no display text — render as plain
            }
          }
        } else {
          // Same-map: {{id}} or {{slug}} or {{id|display}} or {{slug|display}}
          const pipe    = inner.indexOf('|');
          const idStr   = pipe === -1 ? inner.trim() : inner.slice(0, pipe).trim();
          const idNum   = parseInt(idStr, 10);
          const locMatch = !isNaN(idNum)
            ? allLocations.find(l => l.id === idNum)
            : allLocations.find(l => l.slug === idStr || (l.aliases || []).includes(idStr));
          if (locMatch) {
            const display = pipe === -1 ? locMatch.name : inner.slice(pipe + 1).trim();
            const targetId = locMatch.id;
            result += `<a class="loc-ref" href="#location-${targetId}">${esc(display)}</a>`;
          } else {
            result += esc(inner); // id/slug not found — render as plain
          }
        }
      } else if (m[3] !== undefined) { result += `<strong>${renderText(m[3])}</strong>`;
      } else if (m[4] !== undefined) { result += `<u>${renderText(m[4])}</u>`;
      } else if (m[5] !== undefined) { result += `<s>${renderText(m[5])}</s>`;
      } else if (m[6] !== undefined) { result += `<code>${esc(m[6])}</code>`;
      } else if (m[7] !== undefined) { // [label](url)
        result += `<a href="${esc(m[8])}" rel="noopener">${esc(m[7])}</a>`; //target="_blank" removed
      } else if (m[9] !== undefined) { result += `<em>${renderText(m[9])}</em>`;
      }
      last = m.index + m[0].length;
    }
    result += esc(str.slice(last));
    return result;
  }

  // Render an array of paragraph items (strings or block objects) to HTML.
  // Consecutive "- " list items are grouped into a <ul>.
  // forceList: treat every string item as a <li> (used for rumors).
  function renderParas(items, forceList) {
    if (!items || !items.length) return '';
    let html = '';
    let inList = false;
    items.forEach(item => {
      if (item && typeof item === 'object' && item.block) {
        // Block object
        if (inList) { html += '</ul>'; inList = false; }
        const lines = Array.isArray(item.lines) ? item.lines :
                      (item.text || '').split('\n');
        const content = lines.map(l => esc(l)).join('\n');
        html += `<div class="block block-${esc(item.block || 'mono')}"><pre>${content}</pre></div>`;
      } else if (typeof item === 'string') {
        const isBullet = forceList || item.startsWith('- ');
        const text = forceList ? item : (isBullet ? item.slice(2) : item);
        if (isBullet) {
          if (!inList) { html += '<ul>'; inList = true; }
          html += `<li>${renderText(text)}</li>`;
        } else {
          if (inList) { html += '</ul>'; inList = false; }
          html += `<p class="drawer-text">${renderText(text)}</p>`;
        }
      }
    });
    if (inList) html += '</ul>';
    return html;
  }

  // Build a drawer section block: hr + label + optional subtitle + body HTML.
  // isFirst: suppress the leading <hr> for the very first section.
  function drawerSection(label, bodyHtml, opts) {
    if (!bodyHtml) return '';
    const { isFirst, subtitle, icon, format, collapsed } = opts || {};
    const formats = (format || '').split(' ').filter(Boolean);
    const cls = ['drawer-section', ...formats.map(f => 'drawer-section--' + f)].join(' ');
    const iconKey = resolveType(icon);
    const iconHtml = icon ? (LOCATION_ICONS[iconKey]
      ? `<span class="loc-type-icon section-icon" title="${LOCATION_LABELS[iconKey] || iconKey}" aria-label="${LOCATION_LABELS[iconKey] || iconKey}">${LOCATION_ICONS[iconKey]}</span>`
      : `<span class="loc-type-icon section-icon" aria-hidden="true">${icon}</span>`) : '';
    const subtitleHtml = subtitle ? `<span class="drawer-label-subtitle">${esc(subtitle)}</span>` : '';
    const collapseId = collapsed ? `sec-${Math.random().toString(36).slice(2,7)}` : '';
    const collapseAttr = collapsed ? ` data-collapse="${collapseId}"` : '';
    const toggleHtml = collapsed
      ? `<button class="drawer-section-toggle" aria-expanded="false" aria-controls="${collapseId}" aria-label="Show ${esc(label)}">▶</button>` : '';  //BUG (Feature): Replace with SVG plus sign that transforms into a minus sign (two lines, one rotates to horizontal position on click, use zoom minus symbol SVG)
    const bodyWrapOpen  = collapsed ? `<div class="drawer-section-body" id="${collapseId}" hidden>` : '';
    const bodyWrapClose = collapsed ? `</div>` : '';
    return `${isFirst ? '' : '<hr class="drawer-divider">'}
    <div class="${cls}"${collapseAttr}>
      <p class="drawer-label">${iconHtml}${esc(label)}${subtitleHtml}${toggleHtml}</p>
      ${bodyWrapOpen}${bodyHtml}${bodyWrapClose}
    </div>`;
  }

  function hasData(loc) {
    if (loc._gm && loc._gm.hidden) return false;
    return !!(
      loc.desc ||
      (loc.known   && loc.known.length)   ||
      (loc.rumors  && loc.rumors.length)  ||
      (loc.history && loc.history.length) ||
      (loc.connections && loc.connections.length) ||
      (loc.sections && loc.sections.length) ||
      (loc.npcs    && loc.npcs.length)
    );
  }

  // ---- Pan + zoom --------------------------------------------------------
  // Zoom is applied by setting explicit width/height on the image (and wrap to match).
  // No CSS transform is used — this keeps the SVG overlay's coordinate space exactly
  // aligned with the image at all zoom levels, with no double-scaling or margin offsets.

  let scale    = 1;   // current scale; set properly by zoomToFit() on load
  let fitScale = 1;   // the scale that fits the whole map in the viewport
  const MIN_SCALE = 0.10, MAX_SCALE = 4;

  // Zoom label button
  const btnZoomOut  = document.getElementById('btn-zoom-out');
  const btnZoomIn   = document.getElementById('btn-zoom-in');
  const btnZoomFit  = document.getElementById('btn-zoom-fit');

  function updateZoomLabel() {
    if (btnZoomFit) btnZoomFit.textContent = Math.round(scale * 100) + '%';
  }

  // Apply the current scale: resize the image and wrap to scaledW × scaledH.
  // The SVG overlay is width:100%;height:100% of the wrap, so it always matches exactly.
  // No transform — no double-scaling, no coordinate offset.
  // The centering target is .map-frame when neighbor bands are present (it wraps
  // .map-wrap + bands), or .map-wrap itself when there are no bands (frame===null).
  // All margin operations route through this helper so the rest of the code is
  // unchanged regardless of whether the frame element exists.
  const marginEl = frame || wrap;

  function syncWrapSize() {
    const scaledW = Math.round(imgW * scale);
    const scaledH = Math.round(imgH * scale);
    mapImg.style.width  = scaledW + 'px';
    mapImg.style.height = scaledH + 'px';
    wrap.style.width    = scaledW + 'px';
    wrap.style.height   = scaledH + 'px';
    // When the scaled map is smaller than the viewport in either axis, scrollLeft/Top
    // cannot center it (there is no overflow to scroll). Use margins so the
    // frame (image + bands) is visually centered inside the viewport instead.
    // Use the frame's full rendered size (includes band columns/rows) so that
    // the bands don't push the image off-center.
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const frameW = marginEl.offsetWidth  || scaledW;
    const frameH = marginEl.offsetHeight || scaledH;
    marginEl.style.marginLeft   = frameW < vw ? Math.floor((vw - frameW) / 2) + 'px' : '0';
    marginEl.style.marginTop    = frameH < vh ? Math.floor((vh - frameH) / 2) + 'px' : '0';
    marginEl.style.marginRight  = '0';
    marginEl.style.marginBottom = '0';
    marginEl.style.transform    = '';   // clear any leftover transform from old code
  }

  // Pan the map so that map-pixel (mapX, mapY) — in scaled pixels — sits at
  // viewport offset (vx, vy).  Works in both modes:
  //   • scroll mode  (scaled map > viewport): adjusts scrollLeft/scrollTop.
  //   • margin mode  (scaled map ≤ viewport): adjusts marginLeft/marginTop.
  // The two modes can apply independently per axis (e.g. portrait map that
  // overflows vertically but not horizontally).
  function panMapTo(scaledX, scaledY, vx, vy) {
    const scaledW = Math.round(imgW * scale);
    const scaledH = Math.round(imgH * scale);
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;

    if (scaledW >= vw) {
      // Overflow horizontally — use scroll
      viewport.scrollLeft = scaledX - vx;
      marginEl.style.marginLeft = '0';
    } else {
      // Fits horizontally — use margin to shift
      // We want the map's scaledX to appear at viewport position vx:
      //   marginLeft + scaledX = vx  →  marginLeft = vx - scaledX
      // But we also clamp so the map doesn't leave the viewport.  
      let ml = vx - scaledX;
      ml = Math.max(0, Math.min(vw - scaledW, ml));
      marginEl.style.marginLeft = ml + 'px';
      viewport.scrollLeft = 0;
    }

    if (scaledH >= vh) {
      viewport.scrollTop = scaledY - vy;
      marginEl.style.marginTop = '0';
    } else {
      let mt = vy - scaledY;
      mt = Math.max(0, Math.min(vh - scaledH, mt));
      marginEl.style.marginTop = mt + 'px';
      viewport.scrollTop = 0;
    }
  }

  function applyScale(newScale, focalX, focalY) {
    // focalX/Y are viewport-relative coords of the zoom focal point.
    // We want the map pixel under the focal point to stay stationary.
    // When the wrap is margin-centered (smaller than viewport), scrollLeft is 0
    // but the map starts at marginLeft — account for that offset here.
    const marginL = parseInt(marginEl.style.marginLeft,  10) || 0;
    const marginT = parseInt(marginEl.style.marginTop,   10) || 0;
    // Map pixel under focal = (scroll + focal - margin) / scale
    const mapX = (viewport.scrollLeft + focalX - marginL) / scale;
    const mapY = (viewport.scrollTop  + focalY - marginT) / scale;
    scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, newScale));
    syncWrapSize();  // recalculates margins for new scale
    panMapTo(mapX * scale, mapY * scale, focalX, focalY);
    updateZoomLabel();
  }

  function zoomToFit() {
    // Bands (N/S/W/E) are fixed-size CSS elements that don't scale with the image.
    // We need to fit the image into the viewport space left over after the bands.
    // Band thickness is constant (CSS px), not affected by scale — but we need
    // the wrap to have a real size first so we can measure frame vs wrap.
    // Strategy: apply a provisional unconstrained fit, call syncWrapSize to give
    // wrap real dimensions, then measure band thickness and recompute the final scale.
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;

    // Pass 1 — provisional scale (no band correction, same as old behaviour)
    scale = Math.min(vw / imgW, vh / imgH);
    syncWrapSize();

    // Pass 2 — measure actual band thickness now that wrap has real dimensions
    const bandW = frame ? Math.max(0, frame.offsetWidth  - wrap.offsetWidth)  : 0;
    const bandH = frame ? Math.max(0, frame.offsetHeight - wrap.offsetHeight) : 0;
    fitScale = Math.min(
      (vw - bandW) / imgW,
      (vh - bandH) / imgH
    );
    scale = fitScale;
    syncWrapSize();

    // center the frame (image + bands) in the viewport
    viewport.scrollLeft = Math.max(0, (frame ? frame.offsetWidth  : imgW * scale) - vw) / 2;
    viewport.scrollTop  = Math.max(0, (frame ? frame.offsetHeight : imgH * scale) - vh) / 2;
    updateZoomLabel();
  }

  // Fit on load (after image has dimensions).
  // Always defer to requestAnimationFrame so viewport.clientWidth/Height are
  // valid — without it, a cached image triggers zoomToFit() synchronously
  // during script evaluation when the viewport may still have zero dimensions,
  // producing a bogus fitScale that the ResizeObserver never corrects.
  function scheduleZoomToFit() {
    requestAnimationFrame(zoomToFit);
  }
  if (mapImg.complete) {
    scheduleZoomToFit();
  } else {
    mapImg.addEventListener('load', scheduleZoomToFit, { once: true });
  }

  // Zoom buttons
  if (btnZoomIn)  btnZoomIn.addEventListener('click',  () => applyScale(scale * 1.25, viewport.clientWidth / 2, viewport.clientHeight / 2));
  if (btnZoomOut) btnZoomOut.addEventListener('click', () => applyScale(scale * 0.8,  viewport.clientWidth / 2, viewport.clientHeight / 2));
  if (btnZoomFit) btnZoomFit.addEventListener('click', zoomToFit);

  // Refit when the viewport element itself changes size (window resize, orientation,
  // drawer open/close shrinking available space).
  // ResizeObserver fires per-frame, already batched by the browser — no debounce needed.
  // Falls back to a debounced window.resize listener if ResizeObserver is unavailable.
  function onViewportResize() {
    const atFit = Math.abs(scale - fitScale) < 0.001;
    if (atFit) {
      zoomToFit();
    } else {
      // Not at fit scale — just update wrap size to keep scroll area correct
      // without changing scale or scroll position.
      syncWrapSize();
    }
  }

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(onViewportResize).observe(viewport);
  } else {
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(onViewportResize, 100);
    });
  }

  // Wheel zoom — always intercept on the viewport to prevent browser page zoom.
  // Ctrl/Cmd+Wheel zooms the map; plain wheel scrolls (default overflow behaviour).
  viewport.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.metaKey) return; // let plain scroll pass through
    e.preventDefault();
    e.stopPropagation();
    const rect   = viewport.getBoundingClientRect();
    const focalX = e.clientX - rect.left;
    const focalY = e.clientY - rect.top;
    applyScale(scale * (e.deltaY > 0 ? 0.9 : 1.1), focalX, focalY);
  }, { passive: false });

  // Mouse Double-click to zoom in (or out)
  // Hold CTRL/Command key to zoom out
  // BUG (Low): it doesn't register again after a beat if you double click again on the exact same spot (not a problem if you move the mouse to a new spot and then double click again)
  viewport.addEventListener("dblclick", e => {
    if (e.ctrlKey || e.metaKey) //Zoom Out
    {
      e.preventDefault();
      e.stopPropagation();
      const rect   = viewport.getBoundingClientRect();
      const focalX = e.clientX - rect.left;
      const focalY = e.clientY - rect.top;
      applyScale(scale * 0.70, focalX, focalY);
    }
    else //Zoom in
    {
      e.preventDefault();
      e.stopPropagation();
      const rect   = viewport.getBoundingClientRect();
      const focalX = e.clientX - rect.left;
      const focalY = e.clientY - rect.top;
      applyScale(scale * 1.40 , focalX, focalY);
    }
  }, { passive: false });

  // Touch double-tap to zoom in
  // BUG (Feature): Likely no keyboard for a tablet/phone, so CTRL/Command is not available (there may be another solution like two finger double tap to zoom out, or single tap + hold/drag zooms)
  // Seems touchstart is already registered for a separate purpose (panning the map)
  
  // Also block Ctrl+Wheel on the whole document so it never reaches Safari's
  // page-zoom handler even if the event somehow escapes the viewport.
  document.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) e.preventDefault();
  }, { passive: false });

  // Touch: single-finger pan + two-finger pinch-to-zoom.
  // Both are handled here so touch-action:none can be set for the whole gesture.
  // Native overflow scroll is NOT used — it cannot move a margin-centered wrap.
  (function () {
    let touches = {}, pinchDist0 = null, panning = false, hasPanned = false;
    // Single-finger pan state
    let panStartX = 0, panStartY = 0, panStartScrollLeft = 0, panStartScrollTop = 0,
        panStartMarginL = 0, panStartMarginT = 0;
    // The element the touch started on (used to synthesise a click for taps)
    let tapTarget = null;

    // Movement threshold (px) below which a touch is treated as a tap, not a pan
    const TAP_THRESHOLD = 6;

    function dist2(t) {
      const ids = Object.keys(t);
      if (ids.length < 2) return null;
      const a = t[ids[0]], b = t[ids[1]];
      return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
    }
    function mid2(t) {
      const ids = Object.keys(t);
      const a = t[ids[0]], b = t[ids[1]];
      const r = viewport.getBoundingClientRect();
      return { x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top };
    }

    viewport.addEventListener('touchstart', e => {
      Array.from(e.changedTouches).forEach(t => { touches[t.identifier] = t; });
      const count = Object.keys(touches).length;
      if (count === 1) {
        // Single finger — prepare to pan. Do NOT call e.preventDefault() here;
        // that would suppress click-synthesis and break hotspot taps on iOS/iPad.
        // We instead call preventDefault() in touchmove once real movement is detected.
        panning = true;
        hasPanned = false;
        const t = touches[Object.keys(touches)[0]];
        tapTarget = e.target;
        panStartX = t.clientX; panStartY = t.clientY;
        panStartScrollLeft = viewport.scrollLeft;
        panStartScrollTop  = viewport.scrollTop;
        panStartMarginL = parseInt(marginEl.style.marginLeft, 10) || 0;
        panStartMarginT = parseInt(marginEl.style.marginTop,  10) || 0;
        viewport.style.touchAction = 'none'; // take over — no native scroll
      } else if (count === 2) {
        // Second finger added — switch to pinch
        hasPanned = true; // treat multi-touch as a pan (suppress tap)
        pinchDist0 = dist2(touches);
        e.preventDefault();
      }
    }, { passive: false });

    viewport.addEventListener('touchmove', e => {
      Array.from(e.changedTouches).forEach(t => { touches[t.identifier] = t; });
      const count = Object.keys(touches).length;
      if (count === 2 && pinchDist0) {
        e.preventDefault();
        // Pinch zoom
        const d = dist2(touches);
        if (d) { applyScale(scale * d / pinchDist0, mid2(touches).x, mid2(touches).y); pinchDist0 = d; }
      } else if (count === 1 && panning) {
        const t = touches[Object.keys(touches)[0]];
        const dx = t.clientX - panStartX;
        const dy = t.clientY - panStartY;
        // Only commit to panning once movement exceeds the tap threshold
        if (!hasPanned && Math.hypot(dx, dy) < TAP_THRESHOLD) return;
        hasPanned = true;
        e.preventDefault();
        // Single-finger pan — same margin-or-scroll logic as mouse drag
        const scaledW = Math.round(imgW * scale);
        const scaledH = Math.round(imgH * scale);
        const vw = viewport.clientWidth;
        const vh = viewport.clientHeight;
        if (scaledW >= vw) {
          viewport.scrollLeft = panStartScrollLeft - dx;
        } else {
          let ml = panStartMarginL + dx;
          ml = Math.max(0, Math.min(vw - scaledW, ml));
          marginEl.style.marginLeft = ml + 'px';
        }
        if (scaledH >= vh) {
          viewport.scrollTop = panStartScrollTop - dy;
        } else {
          let mt = panStartMarginT + dy;
          mt = Math.max(0, Math.min(vh - scaledH, mt));
          marginEl.style.marginTop = mt + 'px';
        }
      }
    }, { passive: false });

    viewport.addEventListener('touchend', e => {
      Array.from(e.changedTouches).forEach(t => { delete touches[t.identifier]; });
      const count = Object.keys(touches).length;
      if (count < 2) pinchDist0 = null;
      if (count === 0) {
        const wasPan = hasPanned;
        panning = false;
        hasPanned = false;
        viewport.style.touchAction = ''; // restore default when all fingers lift
        // If the finger lifted without meaningful movement, it was a tap.
        // Synthesise a click so hotspot handlers fire (iOS suppresses click when
        // touchAction:'none' + no native scroll is in play).
        if (!wasPan && tapTarget) {
          tapTarget.click();
        }
        tapTarget = null;
      } else if (count === 1) {
        // One finger remains after pinch — restart single-finger pan from here
        panning = true;
        hasPanned = true; // already a multi-touch gesture, don't treat as tap
        const t = touches[Object.keys(touches)[0]];
        panStartX = t.clientX; panStartY = t.clientY;
        panStartScrollLeft = viewport.scrollLeft;
        panStartScrollTop  = viewport.scrollTop;
        panStartMarginL = parseInt(marginEl.style.marginLeft, 10) || 0;
        panStartMarginT = parseInt(marginEl.style.marginTop,  10) || 0;
      }
    });

    viewport.addEventListener('touchcancel', e => {
      Array.from(e.changedTouches).forEach(t => { delete touches[t.identifier]; });
      pinchDist0 = null; panning = false; hasPanned = false; tapTarget = null;
      if (Object.keys(touches).length === 0) viewport.style.touchAction = '';
    });
  })();

  // Mouse drag-to-pan (touch is handled by the touch block above)
  (function () {
    let dragging = false, startX, startY, startScrollLeft, startScrollTop, startMarginL, startMarginT;

    viewport.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('rect') || e.target.closest('.neighbor-tab') || e.pointerType === 'touch') return;
      dragging = true;
      startX = e.clientX; startY = e.clientY;
      startScrollLeft = viewport.scrollLeft;
      startScrollTop  = viewport.scrollTop;
      startMarginL = parseInt(marginEl.style.marginLeft, 10) || 0;
      startMarginT = parseInt(marginEl.style.marginTop,  10) || 0;
      viewport.setPointerCapture(e.pointerId);
      viewport.style.cursor = 'grabbing';
    });
    viewport.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const scaledW = Math.round(imgW * scale);
      const scaledH = Math.round(imgH * scale);
      const vw = viewport.clientWidth;
      const vh = viewport.clientHeight;
      if (scaledW >= vw) {
        viewport.scrollLeft = startScrollLeft - dx;
      } else {
        let ml = startMarginL + dx;
        ml = Math.max(0, Math.min(vw - scaledW, ml));
        marginEl.style.marginLeft = ml + 'px';
      }
      if (scaledH >= vh) {
        viewport.scrollTop = startScrollTop - dy;
      } else {
        let mt = startMarginT + dy;
        mt = Math.max(0, Math.min(vh - scaledH, mt));
        marginEl.style.marginTop = mt + 'px';
      }
    });
    viewport.addEventListener('pointerup',     () => { dragging = false; viewport.style.cursor = ''; });
    viewport.addEventListener('pointercancel', () => { dragging = false; viewport.style.cursor = ''; });
  })();

  // ---- Scroll map to center a hotspot ------------------------------------

  function scrollToHotspot(loc) {
    // Coordinates are in original image space; scale them to current zoom.
    // panMapTo handles both margin-centered and scroll-overflow axes.
    // Guard: coord-less locations have no coords to scroll to.
    // Guard: no_scroll:true suppresses panning (e.g. the map's own name label —
    //   clicking it should open the drawer without repositioning the view).
    if (!loc.coords || loc.no_scroll) return;
    const [x1, y1, x2, y2] = loc.coords;
    const cx = ((x1 + x2) / 2) * scale;
    const cy = ((y1 + y2) / 2) * scale;
    panMapTo(cx, cy, viewport.clientWidth / 2, viewport.clientHeight / 2);
  }

  // ---- Load data ---------------------------------------------------------

  // ---- Data fetch sequence ------------------------------------------------
  // All secondary data files (gods, npcs, party, location-index) are fetched
  // in parallel, then locations are fetched. All secondary fetches are
  // non-fatal — if they fail, tokens degrade gracefully (no link / auto-slug portrait).
  const dataBase = (dataUrl || '').replace(/\/[^/]+$/, '/');

  // Helper: build a flat alias→entry lookup from an array of entries.
  function buildAliasMap(entries, aliasKey) {
    const map = {};
    for (const entry of entries) {
      for (const alias of (entry[aliasKey] || [])) {
        map[alias] = entry;
      }
      // Always index by the primary key too
      if (entry.key)  map[entry.key]  = entry;
      if (entry.id)   map[entry.id]   = entry;
      if (entry.name) map[entry.name] = entry;
    }
    return map;
  }

  // Helper: build alias map for godData (keyed dict, not array).
  function buildGodAliasMap(godsDict) {
    const map = {};
    for (const [slug, entry] of Object.entries(godsDict)) {
      map[slug] = entry;
      for (const alias of (entry.aliases || [])) {
        map[alias] = entry;
      }
    }
    return map;
  }

  const secondaryFetches = [
    fetch(dataBase + 'gods-data.json').then(r => r.json())
      .then(data => { godData = buildGodAliasMap(data.gods || data); })
      .catch(() => {}),
    fetch(dataBase + 'npcs-data.json').then(r => r.json())
      .then(data => { npcData = buildAliasMap(data.npcs || [], 'aliases'); })
      .catch(() => {}),
    fetch(dataBase + 'party-data.json').then(r => r.json())
      .then(data => { partyData = buildAliasMap(data.party || [], 'aliases'); })
      .catch(() => {}),
    fetch(dataBase + 'location-index.json').then(r => r.json())
      .then(data => { locationIndex = data; })
      .catch(() => {}),
  ];

  // Wait for all secondary data before fetching locations so renderText()
  // has full lookup tables available when the drawer is first opened.
  Promise.all(secondaryFetches).then(() => fetch(dataUrl))
    .then(r => r.json())
    .then(data => {
      const mapConfig   = data.config    || {};
      const locations   = data.locations || [];
      const neighbors   = data.neighbors || [];

      // Map-level flags from config block
      if (mapConfig.anchor_debug) window.MAP_CONFIG.anchor_debug = true;
      if (mapConfig.no_auto_focus === false) {
        noAutoFocus = false;
      }

      // Inject neighbor bands now that we have the data.
      // window.buildNeighborBands is exposed by map-shell.js.
      // The band divs (map-band-n, map-band-w, etc.) must be direct children of
      // .map-frame so the CSS grid places them correctly. Replace the placeholder
      // divs with the band HTML rather than nesting inside them.
      // Always inject — even with no neighbors, empty cardinal bands provide
      // a consistent margin on all four sides.
      if (window.buildNeighborBands) {
        const topEl    = document.getElementById('map-band-top');
        const bottomEl = document.getElementById('map-band-bottom');
        if (topEl) {
          topEl.insertAdjacentHTML('beforebegin', window.buildNeighborBands(neighbors, 'top'));
          topEl.remove();
        }
        if (bottomEl) {
          bottomEl.insertAdjacentHTML('afterend', window.buildNeighborBands(neighbors, 'bottom'));
          bottomEl.remove();
        }
        // Bands change the frame size — recalculate fit so the map centers correctly.
        requestAnimationFrame(zoomToFit);
      }

      locations.forEach(normalizeLoc);
      const sortKey = n => n.name.replace(/^(road to the|road to|to the|to|the|a|an)\s+/i, '');
      const pinTier = p => (p === true || p === 'top') ? 0 : (p === 'bottom') ? 2 : 1;
      locations.sort((a, b) => {
        // Pinned tier: true/"top" → 0, default → 1, "bottom" → 2
        const ap = pinTier(a.pinned), bp = pinTier(b.pinned);
        if (ap !== bp) return ap - bp;
        return sortKey(a).localeCompare(sortKey(b));
      });
      allLocations = locations;

      locations.forEach(loc => {
        const known    = hasData(loc);
        const isLegend = loc.hotspot === 'legend';

        // SVG hotspot rect — only if coords are defined
        let rect = null;
        if (loc.coords) {
          const [x1, y1, x2, y2] = loc.coords;
          rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          rect.setAttribute('x',       x1);
          rect.setAttribute('y',       y1);
          rect.setAttribute('width',   x2 - x1);
          rect.setAttribute('height',  y2 - y1);
          rect.setAttribute('class',   isLegend ? 'hotspot-legend' : (known ? 'hotspot-known' : 'hotspot-unknown'));
          rect.setAttribute('data-id', loc.id);
          if (known || isLegend) {
            rect.setAttribute('role',       'button');
            rect.setAttribute('tabindex',   '0');
            rect.setAttribute('aria-label', loc.name);
          }

          // Tooltip on mousemove
          rect.addEventListener('mousemove', e => {
            const label = loc.name;
            showTooltip(typeIcon(loc.type) + esc(label), e.clientX, e.clientY);
          });
          rect.addEventListener('mouseleave', hideTooltip);

          // Click / keyboard activate
          if (known || isLegend) {
            const activate = e => { e.preventDefault(); hideTooltip(); openDrawer(loc, rect); };
            rect.addEventListener('click', activate);
            rect.addEventListener('keydown', e => {
              if (e.key === 'Enter' || e.key === ' ') activate(e);
            });
          } else {
            // Touch tap on unknown: brief tooltip
            rect.addEventListener('click', e => {
              showTooltip(loc.name, e.clientX, e.clientY);
              setTimeout(hideTooltip, 2000);
            });
          }

          svg.appendChild(rect);
        }

        // Locations list entry — only shown if the location has renderable data (or is a legend hotspot)
        if (known || isLegend) {
          const btn = document.createElement('button');
          btn.className = 'loclist-item';
          btn.setAttribute('data-id', loc.id);
          const dot = loc.notable ? `<span class="loclist-dot" aria-hidden="true"></span>` : `<span class="loclist-dot-gap" aria-hidden="true"></span>`;
          btn.innerHTML = `${dot}${typeIcon(loc.type)}${esc(loc.name)}`;
          btn.addEventListener('click', () => {
            closeLoclist();
            if (loc.coords && !noAutoFocus) scrollToHotspot(loc);
            setTimeout(() => openDrawer(loc, rect), 150);
          });
          loclistBody.appendChild(btn);
        } else if (loc.coords) {
          // Known to exist on the map but no content yet — show as unknown dot, tap shows brief tooltip
          const btn = document.createElement('button');
          btn.className = 'loclist-item';
          btn.setAttribute('data-id', loc.id);
          btn.innerHTML = `<span class="loclist-dot unknown" aria-hidden="true"></span>${typeIcon(loc.type)}${esc(loc.name)}`;
          btn.addEventListener('click', () => {
            closeLoclist();
            if (!noAutoFocus) scrollToHotspot(loc);
            setTimeout(() => {
              const vp = document.querySelector('.map-viewport');
              const r  = vp.getBoundingClientRect();
              showTooltip(loc.name, r.left + r.width / 2, r.top + r.height / 2);
              setTimeout(hideTooltip, 2000);
            }, 300);
          });
          loclistBody.appendChild(btn);
        }
        // else: gm.hidden or no coords and no data — not added to list at all
      });

      // ---- Hash deep-link: #location-<id> -----------------------------------
      const hashMatch = window.location.hash.match(/^#location-(\d+)$/);
      if (hashMatch) {
        const targetId  = parseInt(hashMatch[1], 10);
        const targetLoc = locations.find(l => l.id === targetId);
        if (targetLoc) {
          const targetRect = svg.querySelector(`rect[data-id="${targetId}"]`);
          const activate = () => {
            setTimeout(() => {
              if (targetLoc.coords && !noAutoFocus) scrollToHotspot(targetLoc);
              if (hasData(targetLoc)) openDrawer(targetLoc, targetRect);
            }, 100);
          };
          if (mapImg.complete) {
            activate();
          } else {
            mapImg.addEventListener('load', activate, { once: true });
          }
        }
      }

      // Inject type icons into neighbor tabs after allLocations is populated.
      // open-location tabs: resolve type from the location; link tabs: use data-type.
      // Icon placement: outboard of the label (furthest from the arrow).
      //   labelSide:'after'  → arrowSpan + labelSpan → icon goes afterend the label
      //   labelSide:'before' → labelSpan + arrowSpan → icon goes beforebegin the label
      document.querySelectorAll('.neighbor-tab').forEach(tab => {
        let type = null;
        if (tab.dataset.action === 'open-location') {
          const loc = allLocations.find(l => l.id === Number(tab.dataset.locationId));
          if (loc) type = loc.type;
        } else if (tab.dataset.type) {
          type = tab.dataset.type;
        }
        if (!type) return;
        // Write resolved type back so popover/tooltip can read tab.dataset.type
        tab.dataset.type = type;
        const icon = typeIcon(type);
        if (!icon || icon.includes('loc-type-icon--empty')) return;
        const labelEl  = tab.querySelector('.neighbor-tab-label');
        const arrowEl  = tab.querySelector('.neighbor-tab-arrow');
        if (!labelEl) return;
        // If the arrow precedes the label in DOM, label is on the right → icon goes after label.
        // If the label precedes the arrow, label is on the left → icon goes before label.
        const labelIsRight = arrowEl && arrowEl.compareDocumentPosition(labelEl) & Node.DOCUMENT_POSITION_FOLLOWING;
        labelEl.insertAdjacentHTML(labelIsRight ? 'afterend' : 'beforebegin', icon);
      });

    })
    .catch(err => console.error('map-interactive.js: could not load', dataUrl, err));

  // ---- Back/forward navigation (popstate) ----------------------------------
  // Fires when the browser navigates the history stack (back/forward button).
  // Re-reads the hash and opens the matching drawer, or closes if no hash.
  window.addEventListener('popstate', () => {
    const m = window.location.hash.match(/^#location-(\d+)$/);
    if (m) {
      const idNum = parseInt(m[1], 10);
      const loc   = allLocations.find(l => l.id === idNum);
      if (!loc) return;
      const rect  = svg.querySelector(`rect[data-id="${idNum}"]`);
      if (!noAutoFocus) scrollToHotspot(loc);
      if (hasData(loc)) setTimeout(() => openDrawer(loc, rect), 150);
    } else {
      closeDrawer();
    }
  });

})();
