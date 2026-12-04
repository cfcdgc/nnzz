/* BunsGame UI kit v3 — the "Hamur" (dough) skin for ui-core. Brand look only: no logic, no text, no money format.
   Round islands, a thick cream ink line, one hard shadow, ink-black plates, halftone dots only on accents.
   The same for every BunsGame title; a game sets --ui-accent / --ui-accent-ink and nothing else. See README.md.
   The blocks between the BUILD markers are written by tools/derle.js (icons from ikon/, logo paths, atlas tables). */
(function () {
  'use strict';
  const taban = new URL('.', document.currentScript.src).href;

  // ---- decoration builders (plain strings; nothing here listens, stores or decides) ----
  const f1 = n => Math.round(n * 10) / 10;
  // comic burst: n spikes between radius r1 and r2, each spike a little different (fixed, not random)
  const burst = (n, r1, r2, turn) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + (turn || 0), k = i % 2 ? r1 * (1 + .08 * Math.sin(i * 2.3)) : r2 * (1 + .1 * Math.sin(i * 1.7 + 1));
    p.push(f1(Math.cos(a) * k) + ',' + f1(Math.sin(a) * k)); } return p.join(' '); };
  // scalloped disc (the BUY sticker)
  const scallop = (cx, cy, r, n, d) => { const p = []; for (let i = 0; i < 168; i++) { const a = (i / 168) * Math.PI * 2, k = r + d * Math.cos(a * n); p.push(f1(cx + Math.cos(a) * k) + ',' + f1(cy + Math.sin(a) * k)); } return p.join(' '); };
  // halftone corner: dots that shrink away from the corner
  const corner = () => { let s = ''; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = 114 - i * 12 - (j % 2 ? 6 : 0), y = 6 + j * 10.4, r = 5.2 - Math.hypot(120 - x, y) * .054; if (r > .8) s += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '"/>'; } return s; };
  const dots = id => '<pattern id="' + id + '" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><circle class="b-dot" cx="4.5" cy="4.5" r="2.5"/></pattern>';
  const rays = () => { let s = ''; for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180, b = (i * 30 + 15) * Math.PI / 180; s += '<polygon points="0,0 ' + f1(Math.cos(a) * 400) + ',' + f1(Math.sin(a) * 400) + ' ' + f1(Math.cos(b) * 400) + ',' + f1(Math.sin(b) * 400) + '"/>'; } return s; };
  // the moment backdrop: rays (epic, max), two slanted bands (mega and up), the burst balloon behind the lettering
  const B1 = burst(15, 74, 104, .2), B2 = burst(11, 58, 86, .5);
  const moment = id =>
    '<svg class="b-rays" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice">' + rays() + '</svg>' +
    '<svg class="b-bands" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon class="b-band-ink" points="0,71 100,37 100,55 0,89"/><polygon class="b-band" points="0,66 100,32 100,48 0,82"/>' +
      '<polygon class="b-band-ink" points="0,30 100,60 100,72 0,42"/><polygon class="b-band b-band2" points="0,27 100,57 100,67 0,37"/></svg>' +
    '<svg class="b-burst" viewBox="-116 -116 232 232"><defs>' + dots('bh-' + id) + '<clipPath id="bc-' + id + '"><polygon points="' + B1 + '"/></clipPath></defs>' +
      '<polygon class="b-burst-back" points="' + B2 + '" transform="rotate(14) scale(1.26)"/>' +
      '<polygon class="b-sh" points="' + B1 + '" transform="translate(5 7)"/><polygon class="b-burst-fill" points="' + B1 + '"/>' +
      '<g clip-path="url(#bc-' + id + ')"><rect x="-116" y="6" width="232" height="116" fill="url(#bh-' + id + ')"/></g><polygon class="b-burst-line" points="' + B1 + '"/></svg>';
  const panelCorner = '<svg class="b-corner" viewBox="0 0 120 100" preserveAspectRatio="xMaxYMin meet">' + corner() + '</svg>';
  // the sticker is three scalloped discs: ink ring (4.7 px at 98), cream inner line (2.7 px), accent face
  const ST = scallop(48.4, 47.6, 45.4, 14, 2.1), ST2 = scallop(48.4, 47.6, 40.6, 14, 2.1), ST3 = scallop(48.4, 47.6, 37.8, 14, 2.1);

  /*BUILD:LOGO*/
  const LOGO = {"viewBox":"0 0 476 128","bunBody":"M20 8H56A24 24 0 0 1 56 56L58 58A27 27 0 0 1 58 112H20Z","bunHoles":"<rect x=\"14\" y=\"54.5\" width=\"80\" height=\"5\"/><ellipse cx=\"38\" cy=\"21\" rx=\"3.2\" ry=\"1.7\" transform=\"rotate(-25 38 21)\"/><ellipse cx=\"50\" cy=\"17\" rx=\"3.2\" ry=\"1.7\" transform=\"rotate(10 50 17)\"/><ellipse cx=\"62\" cy=\"22\" rx=\"3.2\" ry=\"1.7\" transform=\"rotate(35 62 22)\"/><ellipse cx=\"44\" cy=\"31\" rx=\"3.2\" ry=\"1.7\" transform=\"rotate(-5 44 31)\"/><ellipse cx=\"57\" cy=\"33\" rx=\"3.2\" ry=\"1.7\" transform=\"rotate(20 57 33)\"/><g class=\"bui-eyes\"><circle cx=\"42\" cy=\"82\" r=\"4.6\"/><circle cx=\"62\" cy=\"82\" r=\"4.6\"/></g><path d=\"M46 92q6 6 12 0\" stroke=\"#000\" stroke-width=\"4\" fill=\"none\" stroke-linecap=\"round\"/>","bunAt":[-10,4],"letters":"M112.29 41.28Q112.29 39.2 121.58 39.2Q130.88 39.2 130.88 41.28V89.01Q130.88 99.62 124.62 106.33Q118.37 113.04 107.36 113.04Q96.36 113.04 89.46 106.12Q82.56 99.20 82.56 87.45V41.38Q82.56 39.30 91.86 39.30Q101.15 39.30 101.15 41.38V88.28Q101.15 90.36 102.95 91.61Q104.84 92.86 106.89 92.86Q108.95 92.86 110.62 91.72Q112.29 90.57 112.29 88.28ZM185.01 109.71Q185.01 111.89 176.96 111.89Q168.91 111.89 168.22 110.33L153.92 77.88V110.23Q153.92 112.10 145.99 112.10Q138.07 112.10 138.07 110.23V40.65Q138.07 39.09 144.84 39.09Q147.49 39.09 151.05 39.66Q154.60 40.24 155.37 41.8L169.08 73.83V41.17Q169.08 39.2 177.04 39.2Q185.01 39.2 185.01 41.17ZM195.80 86.62Q197.43 88.18 201.41 90.88Q205.40 93.59 209.04 93.59Q212.68 93.59 212.68 90.16Q212.68 88.6 211.65 87.40Q210.62 86.20 207.88 84.64Q205.14 83.08 203.77 82.20Q202.40 81.32 200.13 79.29Q197.86 77.26 196.66 75.08Q193.23 69.15 193.23 60.0Q193.23 50.84 198.84 44.55Q204.45 38.26 213.53 38.26Q219.70 38.26 224.93 39.87Q230.15 41.48 230.32 44.08Q230.32 44.40 230.32 44.71Q230.32 48.35 228.44 53.91Q226.55 59.48 225.78 60.10Q220.30 56.67 215.98 56.67Q211.65 56.67 211.65 60.41Q211.65 62.70 214.82 64.47Q215.50 64.88 216.79 65.61Q218.07 66.34 219.74 67.33Q221.41 68.32 223.34 69.82Q225.27 71.33 227.50 73.83Q232.04 79.03 232.04 87.56Q232.04 98.68 226.98 105.75Q221.93 112.83 211.39 113.04Q206.25 113.04 202.10 112.0Q197.94 110.96 194.86 107.94Q191.78 104.92 191.78 100.66Q191.78 96.4 193.06 92.18Q194.35 87.97 195.80 86.62ZM270.75 90.26 270.92 76.12Q270.92 74.66 273.41 74.19Q275.89 73.72 277.52 73.72L280.86 74.03Q284.12 74.66 284.12 76.22L283.77 108.77Q282.06 110.23 276.88 111.63Q271.70 113.04 265.01 113.04Q252.59 113.04 244.97 103.26Q237.35 93.48 237.35 74.56Q237.35 58.44 244.80 48.35Q252.25 38.26 265.44 38.26Q271.44 38.26 276.28 39.66Q281.12 41.07 282.92 43.46Q283.00 44.29 283.00 46.58Q283.00 48.87 281.72 53.08Q280.43 57.29 278.80 59.37Q277.18 61.45 276.45 61.45Q275.72 61.45 274.91 60.67Q274.09 59.89 271.70 59.01Q269.30 58.12 267.07 58.12Q261.76 58.12 258.46 62.28Q255.16 66.44 255.16 75.18Q255.16 83.92 258.55 88.44Q261.93 92.96 266.34 92.96Q270.75 92.96 270.75 90.26ZM332.51 112.20Q325.06 112.20 324.46 109.29L321.63 95.88H308.01L305.53 108.77Q305.02 112.0 297.31 112.0Q293.20 112.0 291.22 111.42Q289.25 110.85 289.25 110.54L304.42 40.13Q304.42 39.30 316.15 39.30Q327.89 39.30 327.89 40.13L342.70 110.64Q342.70 111.37 338.76 111.79Q334.82 112.20 332.51 112.20ZM310.16 82.67H319.15L315.29 61.14H314.78ZM408.32 112.10Q400.69 112.10 400.69 110.02L398.90 68.32L388.45 110.54Q388.10 111.79 382.62 111.79Q377.14 111.79 376.97 110.64L366.17 67.90L364.98 109.4Q364.89 110.96 361.72 111.53Q358.55 112.10 356.45 112.10Q354.35 112.10 352.38 111.79Q348.27 111.06 348.36 109.19L350.33 41.59Q350.33 39.09 360.78 39.09Q363.86 39.09 368.32 39.66Q372.77 40.24 373.28 41.90L382.88 74.66L391.27 41.8Q392.04 39.09 403.09 39.09Q406.26 39.09 410.67 39.66Q415.08 40.24 415.08 41.69L417.57 109.92Q417.57 111.06 414.23 111.58Q410.89 112.10 408.32 112.10ZM453.89 68.11Q455.51 68.11 455.51 75.39Q455.51 77.57 455.13 80.53Q454.74 83.50 453.72 83.50H442.84V93.90H458.60Q460.05 93.90 460.57 98.48Q460.83 100.45 460.83 102.69Q460.83 104.92 460.31 108.46Q459.80 112.0 458.60 112.0H429.30Q426.05 112.0 426.05 108.77V41.90Q426.05 39.2 428.02 39.2H458.68Q460.48 39.2 460.48 48.40Q460.48 57.60 458.68 57.60H442.84V68.11Z","lettersAt":[4,4]};
    /*BUILD:END*/

  Arayuz.gorunum({
    ad: 'buns',
    surum: '3.2.2',
    duzen: 'orta',                // core bar variant: SPIN in the middle between auto and turbo (ui-core arayuz.css "orta")
    taban,

    sablonlar: {
      // the BUY sticker: scalloped disc with a heavy ink ring, a cream inner line, the accent face, halftone on the lower half, hard shadow
      'bar-buy': '<svg class="b-sticker" viewBox="0 0 100 100"><defs>' + dots('bh-buy') + '<clipPath id="bc-buy"><polygon points="' + ST3 + '"/></clipPath></defs>' +
        '<polygon class="b-sh" points="' + ST + '" transform="translate(2.6 3.4)"/><polygon class="b-st-ring" points="' + ST + '"/><polygon class="b-st-line" points="' + ST2 + '"/><polygon class="b-st-fill" points="' + ST3 + '"/>' +
        '<g clip-path="url(#bc-buy)"><rect x="0" y="54" width="100" height="50" fill="url(#bh-buy)"/></g><path class="b-st-peel" d="M21.5 35.5A29 29 0 0 1 35 22.4"/></svg>',
      // the free-spin counter that takes the sticker's place in a bonus: a small cream bun
      'bar-fs': '<svg class="b-fsdisc" viewBox="0 0 100 100"><defs>' + dots('bh-fs') + '<clipPath id="bc-fs"><circle cx="49" cy="48" r="38"/></clipPath></defs>' +
        '<circle class="b-sh" cx="52.6" cy="52.6" r="43"/><circle class="b-fs-rim" cx="49" cy="48" r="43"/><circle class="b-fs-fill" cx="49" cy="48" r="38"/>' +
        '<g clip-path="url(#bc-fs)"><rect x="0" y="62" width="100" height="40" fill="url(#bh-fs)"/></g></svg>',
      // spin: a thin cel shade on the lower right of the white bun (no dots: the mark stays clean)
      'bar-spin': '<svg class="b-spin" viewBox="0 0 100 100"><circle class="b-sp-shade" cx="50" cy="50" r="42.2"/><circle class="b-sp-light" cx="47.2" cy="46.6" r="40.6"/></svg>',
      'bar-auto': '<i></i>', 'bar-skip': '<i></i>', 'bar-turbo': '<i></i>',
      'bigwin': moment('bw'), 'bonusintro': moment('bi'), 'bonustotal': moment('bt'), 'mystery': moment('my'),
      'buy-panel': panelCorner, 'confirm-panel': panelCorner, 'replay-panel': panelCorner, 'settings-panel': panelCorner, 'rules-panel': panelCorner,
      'auto-panel': panelCorner, 'bet-panel': panelCorner, 'error-panel': panelCorner, 'bonusintro-panel': panelCorner, 'bonustotal-panel': panelCorner, 'mystery-panel': panelCorner,
      'intro-game': '<svg class="b-corner b-corner--tr" viewBox="0 0 120 100" preserveAspectRatio="xMaxYMin meet">' + corner() + '</svg><svg class="b-corner b-corner--bl" viewBox="0 0 120 100" preserveAspectRatio="xMaxYMin meet">' + corner() + '</svg>',
    },

    // hand-drawn set: 24 px grid, 2.8 line (bet steps 3.2, spin arrows 3.6), round caps; the spin mark is two chunky arrows around the bun's face
    /*BUILD:IKON*/
    ikonlar: {
      spin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="b-arws"><g><path d="M3.73 9.63A8.6 8.6 0 0 1 18.39 6.25" stroke-width="3.6"/><path d="M21.14 3.77L21.87 10.11L15.64 8.72z" fill="currentColor" stroke-width="1.2"/></g><g transform="rotate(180 12 12)"><path d="M3.73 9.63A8.6 8.6 0 0 1 18.39 6.25" stroke-width="3.6"/><path d="M21.14 3.77L21.87 10.11L15.64 8.72z" fill="currentColor" stroke-width="1.2"/></g></g><g class="b-face" fill="currentColor" stroke="none"><ellipse class="b-eye" cx="9.9" cy="11.3" rx="1.25" ry="1.6"/><ellipse class="b-eye" cx="14.1" cy="11.3" rx="1.25" ry="1.6"/><path d="M10.3 14.6q1.7 1.3 3.4 0" fill="none" stroke="currentColor" stroke-width="1.7"/></g></svg>',
      stop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.6" y="5.6" width="12.8" height="12.8" rx="3.2" fill="currentColor" stroke-width="1.5"/></svg>',
      auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 11.6V10.4a3.4 3.4 0 0 1 3.4-3.4h9.6"/><path d="M15.2 4l3.2 3-3.2 3"/><path d="M19.4 12.4v1.2a3.4 3.4 0 0 1-3.4 3.4H6.4"/><path d="M8.8 14l-3.2 3 3.2 3"/></svg>',
      turbo0: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.4 3 5.8 13.2h5l-1.1 7.8 8.5-11.2h-5.3z" stroke-width="2.2"/></svg>',
      turbo1: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.4 3 5.8 13.2h5l-1.1 7.8 8.5-11.2h-5.3z" fill="currentColor" stroke-width="2.2"/></svg>',
      turbo2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.6 3.6 3.4 12.6h4.2l-.9 7.6 7-10.2H9.2z" fill="currentColor" stroke-width="1.8"/><path d="M17.2 3.6 11 12.6h4.2l-.9 7.6 7-10.2h-4.5z" fill="currentColor" stroke-width="1.8"/></svg>',
      menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.6 10c0-4 3.9-6.2 9.4-6.2s9.4 2.2 9.4 6.2z" fill="currentColor" stroke-width="2.4"/><path d="M2.8 15.2h18.4M2.8 20h18.4"/></svg>',
      sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.4 9.2h3.8L10.8 5.2v13.6L6.2 14.8H2.4z" fill="currentColor" stroke-width="2"/><path d="M14.9 8.9a4.4 4.4 0 0 1 0 6.2M18.6 5.9a8.6 8.6 0 0 1 0 12.2"/></svg>',
      mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.4 9.2h3.8L10.8 5.2v13.6L6.2 14.8H2.4z" fill="currentColor" stroke-width="2"/><path d="m15.2 9 6 6m0-6-6 6"/></svg>',
      minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14" stroke-width="3.2"/></svg>',
      plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5v14" stroke-width="3.2"/></svg>',
      skip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 6.6v10.8l6.4-5.4zM13 6.6v10.8l6.4-5.4z" fill="currentColor" stroke-width="1.8"/></svg>',
      close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6.6 6.6 10.8 10.8M17.4 6.6 6.6 17.4"/></svg>',
      check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.2 12.6 4.3 4.3L18.8 7.5"/></svg>',
      info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M12 11.2v5.2M12 7.6v.1"/></svg>',
    },
    /*BUILD:END*/

    // painted numbers: only on the moments (big win amount, bonus total, spin count). Bar and prices stay live text: crisp at 20 px.
    /*BUILD:RAKAM*/
    rakamAtlasi: {"image":"boya/rakam.webp","width":1424,"height":336,"line":168,"mode":"paint","use":["moment"],"glyphs":{"0":{"x":6,"y":0,"w":126,"adv":97,"ink":[9,108]},"1":{"x":138,"y":0,"w":126,"adv":97,"ink":[23,75]},"2":{"x":270,"y":0,"w":126,"adv":97,"ink":[18,91]},"3":{"x":402,"y":0,"w":126,"adv":97,"ink":[15,93]},"4":{"x":534,"y":0,"w":126,"adv":97,"ink":[8,105]},"5":{"x":666,"y":0,"w":126,"adv":97,"ink":[18,88]},"6":{"x":798,"y":0,"w":126,"adv":97,"ink":[13,99]},"7":{"x":930,"y":0,"w":126,"adv":97,"ink":[17,93]},"8":{"x":1062,"y":0,"w":126,"adv":97,"ink":[12,101]},"9":{"x":1194,"y":0,"w":126,"adv":97,"ink":[15,97]},".":{"x":6,"y":168,"w":65,"adv":37,"ink":[6,53]},",":{"x":77,"y":168,"w":77,"adv":48,"ink":[11,59]},"×":{"x":160,"y":168,"w":122,"adv":93,"ink":[18,84]},"%":{"x":288,"y":168,"w":150,"adv":121,"ink":[9,130]},"$":{"x":444,"y":168,"w":110,"adv":81,"ink":[8,96]},"€":{"x":560,"y":168,"w":116,"adv":88,"ink":[11,97]},"£":{"x":682,"y":168,"w":104,"adv":75,"ink":[8,88]},"¥":{"x":792,"y":168,"w":129,"adv":100,"ink":[3,121]},"₺":{"x":927,"y":168,"w":125,"adv":96,"ink":[5,114]},"G":{"x":1058,"y":168,"w":123,"adv":95,"ink":[8,105]},"C":{"x":1187,"y":168,"w":115,"adv":86,"ink":[8,99]},"S":{"x":1308,"y":168,"w":110,"adv":81,"ink":[8,93]}," ":{"adv":36}}},
    /*BUILD:END*/

    /*BUILD:BASLIK*/
    basliklar: {"big":{"src":"boya/baslik-big.webp","w":1796,"h":418},"mega":{"src":"boya/baslik-mega.webp","w":2253,"h":421},"epic":{"src":"boya/baslik-epic.webp","w":2002,"h":443},"max":{"src":"boya/baslik-max.webp","w":2089,"h":443},"total":{"src":"boya/baslik-total.webp","w":2331,"h":420}},
    /*BUILD:END*/

    // durations of this skin's own animations (ms / s) and the look of the particle layer; thresholds and rules are the shell's
    hareket: {
      panel: { ac: 300, kapa: 150 },
      sayim: { big: 2.4, mega: 3.4, epic: 4.4, max: 6.0, toplam: 2.2 },
      kademe: { vurus: 0.3 },
      parcacik: { doku: 'boya/parca.webp', kareler: [[0, 0, 64, 64], [64, 0, 64, 64], [128, 0, 64, 64], [192, 0, 64, 64]],
        big: { adet: 36, sure: 1.6 }, mega: { adet: 64, sure: 2.0 }, epic: { adet: 100, sure: 2.4 }, max: { adet: 150, sure: 3.0 }, toplam: { adet: 44, sure: 1.6 } },
    },

    // UI sounds: the takes listed in kits/bunsgame-ui/ses/manifest.json (files copied into ses/ by tools/derle.js). Contract names
    // (kabuk.SESLER) first, then the names of the sound brief; an event without a file stays silent.
    /*BUILD:SES*/
    sesler: {"tikla":["../ses/ui_click.mp3","../ses/ui_click_2.mp3","../ses/ui_click_3.mp3","../ses/ui_click_4.mp3"],"acKapa":["../ses/ui_toggle.mp3","../ses/ui_toggle_2.mp3","../ses/ui_toggle_3.mp3","../ses/ui_toggle_4.mp3"],"bahisArti":["../ses/ui_bet_up.mp3","../ses/ui_bet_up_2.mp3","../ses/ui_bet_up_3.mp3"],"bahisEksi":["../ses/ui_bet_down.mp3","../ses/ui_bet_down_2.mp3","../ses/ui_bet_down_3.mp3"],"spin":["../ses/ui_spin.mp3","../ses/ui_spin_2.mp3","../ses/ui_spin_3.mp3","../ses/ui_spin_4.mp3"],"dur":["../ses/ui_stop.mp3","../ses/ui_stop_2.mp3","../ses/ui_stop_3.mp3"],"ac":["../ses/ui_menu_open.mp3","../ses/ui_menu_open_2.mp3","../ses/ui_menu_open_3.mp3"],"kapa":["../ses/ui_menu_close.mp3","../ses/ui_menu_close_2.mp3","../ses/ui_menu_close_3.mp3"],"onay":["../ses/ui_buy_confirm.mp3","../ses/ui_buy_confirm_2.mp3","../ses/ui_buy_confirm_3.mp3"],"red":["../ses/ui_error.mp3","../ses/ui_error_2.mp3","../ses/ui_error_3.mp3"],"uyari":["../ses/ui_error.mp3","../ses/ui_error_2.mp3","../ses/ui_error_3.mp3"],"acilis":["../ses/ui_stamp.mp3","../ses/ui_stamp_2.mp3","../ses/ui_stamp_3.mp3"],"tik":["../ses/ui_click.mp3","../ses/ui_click_2.mp3","../ses/ui_click_3.mp3","../ses/ui_click_4.mp3"],"gecis":["../ses/ui_toggle.mp3","../ses/ui_toggle_2.mp3","../ses/ui_toggle_3.mp3","../ses/ui_toggle_4.mp3"],"bahis_arti":["../ses/ui_bet_up.mp3","../ses/ui_bet_up_2.mp3","../ses/ui_bet_up_3.mp3"],"bahis_eksi":["../ses/ui_bet_down.mp3","../ses/ui_bet_down_2.mp3","../ses/ui_bet_down_3.mp3"],"durdur":["../ses/ui_stop.mp3","../ses/ui_stop_2.mp3","../ses/ui_stop_3.mp3"],"menu_ac":["../ses/ui_menu_open.mp3","../ses/ui_menu_open_2.mp3","../ses/ui_menu_open_3.mp3"],"menu_kapa":["../ses/ui_menu_close.mp3","../ses/ui_menu_close_2.mp3","../ses/ui_menu_close_3.mp3"],"alim_onay":["../ses/ui_buy_confirm.mp3","../ses/ui_buy_confirm_2.mp3","../ses/ui_buy_confirm_3.mp3"],"hata":["../ses/ui_error.mp3","../ses/ui_error_2.mp3","../ses/ui_error_3.mp3"]},
    /*BUILD:END*/

    // brand opening: the twin bun drops, squashes, a ring spreads, the wordmark stamps in, the bun blinks. Under 2.5 s; a tap skips (the shell).
    acilis: function (host, o) {
      o = o || {};
      const w = document.createElement('div'); w.className = 'b-ac' + (o.hareketsiz ? ' b-ac--still' : ''); w.setAttribute('role', 'img'); w.setAttribute('aria-label', 'BunsGame');
      if (LOGO) w.innerHTML = '<i class="b-ac-ring"></i><i class="b-ac-ring b-ac-ring2"></i>' +
        '<svg class="b-ac-logo" viewBox="' + LOGO.viewBox + '"><mask id="b-ac-holes" maskUnits="userSpaceOnUse" x="-500" y="-500" width="2000" height="2000"><rect x="-500" y="-500" width="2000" height="2000" fill="#fff"/>' +
        '<g transform="translate(' + LOGO.bunAt + ')" fill="#000">' + LOGO.bunHoles + '</g></mask>' +
        '<ellipse class="b-ac-shadow" cx="' + (LOGO.bunAt[0] + 52) + '" cy="121" rx="46" ry="5"/>' +
        '<g class="b-ac-bun"><g mask="url(#b-ac-holes)"><path transform="translate(' + LOGO.bunAt + ')" d="' + LOGO.bunBody + '"/></g></g>' +
        '<g class="b-ac-word"><path transform="translate(' + LOGO.lettersAt + ')" d="' + LOGO.letters + '"/></g></svg>';
      host.textContent = ''; host.append(w);
      let done = false; const fin = () => { if (done) return; done = true; if (w.isConnected && typeof o.onDone === 'function') o.onDone(); };
      if (o.hareketsiz) fin(); else setTimeout(fin, 2300);
    },
  });
})();
