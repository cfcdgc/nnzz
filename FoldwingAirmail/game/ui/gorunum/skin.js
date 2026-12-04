/* AsteraWorks Burst UI kit v1 — the studio's "Muhur" (Seal) language on the Burst pill, for AsteraWorks Burst games only
   (4 Dec 2026; orkestra/k1-4aralik/BURST-BAR-SPEC.md). One call: Arayuz.gorunum({...}); no logic, no text, no money.
   The bar is one chamfered charcoal plate at the bottom centre with three masses (the player's choice, the bet, a cream verb key with
   the star seal) and a small icon strip; balance, win and best are small text above it; the sound icon sits in the top-right corner.
   Sheets, moments, numerals, titles, particles, sounds and the studio opening are the AW v3 pieces (same studio). A game gives
   --ui-accent (+ --ui-accent-ink) through Arayuz.kur({ accent }) and the verb's word; nothing else. */
(function () {
  'use strict';
  const TABAN = new URL('.', document.currentScript.src).href;   // folder of this file; every asset path below is relative to it

  // ---- decoration (no text, no controls): <i class="aw-pl"> = the chamfered plate (ink contour, lip, brass hairline, flat fill)
  const PLATE = '<i class="aw-pl"></i>', RING = '<i class="aw-ring"></i>';
  const STAR = 'M12 0 14.7 9.3 24 12 14.7 14.7 12 24 9.3 14.7 0 12 9.3 9.3Z';       // the studio's four-pointed star
  const SHIELD = '<i class="aw-sh"><i></i><i></i></i><svg class="aw-sh-star" viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR + '"/></svg>';
  const SPIN = '<svg class="aw-sp" viewBox="0 0 120 120" aria-hidden="true"><circle class="aw-sp-ink" cx="60" cy="60" r="60"/><g class="aw-sp-g">' +
    '<circle class="aw-sp-face" cx="60" cy="57" r="52.5"/><circle class="aw-sp-rim" cx="60" cy="57" r="51"/></g></svg>' + RING;
  const BADGE = '<i class="aw-bd"></i>';
  const MOMENT = '<i class="aw-burst"></i><i class="aw-cor aw-cor1"></i><i class="aw-cor aw-cor2"></i><i class="aw-cor aw-cor3"></i><i class="aw-cor aw-cor4"></i>';
  // the Burst pill: one chamfered plate (bar), a cream verb key with the star seal, chamfered keys for the choice and the bet steps
  const sablonlar = {
    bar: '<i class="aw-pl hap-zemin"></i>',
    'bar-spin': '<i class="aw-pl hap-fiil"></i><svg class="hap-muhur" viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR + '"/></svg>',
    'bar-sound': '<i class="aw-pl hap-ses"></i>', 'bar-bet-plus': '<i class="aw-pl hap-pm"></i>', 'bar-bet-minus': '<i class="aw-pl hap-pm"></i>',
    'bar-secim-opt': '<i class="hap-seg"></i>', 'bar-secim-next': '<i class="hap-seg"></i>',
    bigwin: MOMENT, bonusintro: MOMENT, bonustotal: MOMENT, mystery: MOMENT,
  };
  // panels, cards and wells
  for (const n of ['buy-panel', 'confirm-panel', 'replay-panel', 'settings-panel', 'rules-panel', 'auto-panel', 'bet-panel', 'error-panel',
    'bonusintro-panel', 'bonustotal-panel', 'mystery-panel', 'buy-item', 'mystery-card', 'intro-panel']) sablonlar[n] = PLATE;
  // keys
  for (const n of ['buy-close', 'settings-close', 'rules-close', 'auto-close', 'bet-close', 'buy-bet-minus', 'buy-bet-plus', 'auto-count', 'bet-level',
    'settings-turbo-opt', 'settings-lang-opt', 'rules-tab']) sablonlar[n] = PLATE;
  // buttons (with the press ring)
  for (const n of ['buy-item-action', 'confirm-cancel', 'confirm-ok', 'replay-start', 'settings-rules', 'bonusintro-go', 'bonustotal-go', 'mystery-go',
    'auto-start', 'error-action', 'intro-continue']) sablonlar[n] = PLATE + RING;

  // ---- icons: 24 box, mitred joins, butt caps, solid fills; colour = currentColor. The small bar controls (menu, sound, bet
  // steps) are drawn heavy and edge to edge: they are read at 30 px next to a 112 px spin disc
  const ic = (d, sw) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2.6) + '" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="6" aria-hidden="true">' + d + '</svg>';
  const F = ' fill="currentColor" stroke="none"';
  const SPEAKER = '<path d="M1.2 8.6h4.6l6-4.9v16.6l-6-4.9H1.2z"' + F + '/>';
  const BOLT = 'M13.6 2.2 5.2 13.6h5.2L8.8 21.8l9.6-11.9h-5.6z';
  const ikonlar = {
    // the studio's sign: one heavy turning arrow around the four-pointed star (three shapes; has to read on a 42 px disc).
    // v3.2: ring radius 16.8 / stroke 6.4 in the 48 box; the box is 81 % of the disc, so the ring is ~68 % of it (3-star bars: ~70 %)
    spin: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M39.79 18.25A16.8 16.8 0 1 1 21.08 7.46" stroke="currentColor" stroke-width="6.4"/>' +
      '<path d="M19.94.96 31.89 6.28 22.09 13.17z" fill="currentColor"/><path d="M24 14.4 26.9 21.1 33.6 24 26.9 26.9 24 33.6 21.1 26.9 14.4 24 21.1 21.1z" fill="currentColor"/></svg>',
    // on the verb while a round runs: SKIP (two forward wedges; a tap only hurries the round); in autoplay: STOP (the chamfered square). skin.css shows one
    stop: ic('<g class="hap-i-gec"><path d="M3.2 4.8v14.4l8.4-7.2zM12.4 4.8v14.4l8.4-7.2z"' + F + '/></g><g class="hap-i-dur"><path d="M7.6 4.5h8.8l3.1 3.1v8.8l-3.1 3.1H7.6l-3.1-3.1V7.6z"' + F + '/></g>'),
    auto: ic('<path d="M4.2 11.4V8.9L7.1 6h9.6"/><path d="M16 2.4 21 6l-5 3.6z"' + F + '/><path d="M19.8 12.6v2.5L16.9 18H7.3"/><path d="M8 14.4 3 18l5 3.6z"' + F + '/>'),
    turbo0: ic('<path d="' + BOLT + '"/>', 2.2),
    turbo1: ic('<path d="' + BOLT + '"' + F + '/>'),
    turbo2: ic('<path d="M9.4 2.2 2.6 13h4.3L5.6 21.8l7.8-11.3H9z"' + F + '/><path d="M18 2.2 11.2 13h4.3l-1.3 8.8L22 10.5h-4.4z"' + F + '/>'),
    menu: ic('<path d="M1.5 5.4h21M1.5 12h21M1.5 18.6h21"/>', 3.2),
    sound: ic(SPEAKER + '<path d="m15.2 8.4 2 2.2v2.8l-2 2.2"/><path d="m18.4 4.6 3.2 4.4v6l-3.2 4.4"/>', 2.5),
    mute: ic(SPEAKER + '<path d="m15.2 8.2 7.2 7.6m0-7.6-7.2 7.6"/>', 2.6),
    minus: ic('<path d="M3.5 12h17"/>', 4.2),
    plus: ic('<path d="M3.5 12h17M12 3.5v17"/>', 4.2),
    skip: ic('<path d="M3.2 4.8v14.4l8.4-7.2zM12.4 4.8v14.4l8.4-7.2z"' + F + '/>'),
    close: ic('<path d="m5.4 5.4 13.2 13.2m0-13.2L5.4 18.6"/>', 3),
    check: ic('<path d="m4.4 12.6 5.2 5.2 10-11.4"/>', 3),
    info: ic('<path d="M8.3 3.2h7.4l5.1 5.1v7.4l-5.1 5.1H8.3l-5.1-5.1V8.3z"/><path d="M12 10.8v6.4M12 6.5v2.3" stroke-width="2.8"/>'),
  };

  // ---- the studio opening (the only function a skin may carry): the star seal is stamped on cream paper, ink splashes,
  // a seal ring runs out, then the wordmark is stamped underneath. Painted pieces: boya/intro/. Styles: .awi* in skin.css.
  const SPLASH = [ // [image, angle deg, distance (share of star size), size (share of star size), delay ms, turn deg]
    [0, -165, .50, .30, 0, -20], [1, -20, .52, .27, 30, 25], [2, 168, .46, .30, 15, 10], [3, 12, .48, .28, 45, -15], [4, -92, .44, .22, 60, 0], [5, -130, .40, .20, 25, 30]];
  function acilis(host, opt) {
    opt = opt || {};
    const still = !!opt.hareketsiz, base = TABAN + 'boya/intro/';
    const el = (tag, cls, parent) => { const e = document.createElement(tag); e.className = cls; if (parent) parent.appendChild(e); return e; };
    host.textContent = '';
    const root = el('div', 'awi' + (still ? ' awi-still' : ''), host), shake = el('div', 'awi-shake', root), stage = el('div', 'awi-stage', shake), ink = el('div', 'awi-ink', stage);
    for (const [k, ang, d, s, delay, turn] of SPLASH) {
      const a = ang * Math.PI / 180, img = el('img', 'awi-splash', ink); img.src = base + 'splash' + k + '.webp'; img.alt = ''; img.draggable = false;
      img.style.setProperty('--x', (Math.cos(a) * d).toFixed(3)); img.style.setProperty('--y', (Math.sin(a) * d * .75).toFixed(3));
      img.style.setProperty('--s', s); img.style.setProperty('--r', turn + 'deg'); img.style.animationDelay = (450 + delay) + 'ms';
    }
    el('div', 'awi-ring', stage); el('div', 'awi-shadow', stage);
    const star = el('img', 'awi-star', stage); star.src = base + 'star.webp'; star.alt = ''; star.draggable = false;
    const word = el('img', 'awi-word', shake); word.src = base + 'word.webp'; word.alt = 'AsteraWorks'; word.draggable = false;
    let done = false, timer = 0;
    const end = () => { if (done) return; done = true; clearTimeout(timer); root.removeEventListener('pointerdown', end); root.classList.add('awi-done'); if (typeof opt.onDone === 'function') opt.onDone(); };
    root.addEventListener('pointerdown', end);
    if (still) { end(); return; }
    timer = setTimeout(end, 2200);
  }

  Arayuz.gorunum({
    ad: 'burst-aw',
    surum: '1.0.0',
    taban: TABAN,
    sablonlar,
    ikonlar,
    // painted numerals (carved brass, cut from art/raw/rakam.png by art/kes.py): used for the moment amounts only; the bar,
    // prices and every currency the atlas has no glyph for stay live text in the kit font (tabular Archivo)
    rakamAtlasi: 'boya/rakam.json',
    // painted win titles (art/raw/baslik-a.png, baslik-b.png); fs and bonus are painted too and wait for a slot in the core
    basliklar: {
      big: { src: 'boya/baslik-big.webp', w: 949, h: 179 }, mega: { src: 'boya/baslik-mega.webp', w: 1116, h: 173 },
      epic: { src: 'boya/baslik-epic.webp', w: 988, h: 172 }, max: { src: 'boya/baslik-max.webp', w: 1024, h: 170 },
      total: { src: 'boya/baslik-total.webp', w: 1174, h: 166 },
     
    },
    hareket: {
      panel: { ac: 160, kapa: 110 },
      sayim: { big: 2.2, mega: 3.2, epic: 4.2, max: 5.6, toplam: 2.0 },
      kademe: { vurus: .22 },
      // boya/parca.webp: star, seal coin, ink drop, brass shard, stud (96 px cells)
      parcacik: { doku: 'boya/parca.webp', kareler: [[0, 0, 96, 96], [96, 0, 96, 96], [192, 0, 96, 96], [288, 0, 96, 96], [384, 0, 96, 96]],
        big: { adet: 36, sure: 1.5 }, mega: { adet: 64, sure: 1.9 }, epic: { adet: 100, sure: 2.3 }, max: { adet: 150, sure: 2.9 }, toplam: { adet: 44, sure: 1.6 } },
    },
    // UI sounds: the brand pack itself, one folder up (kit: kits/asteraworks-ui/ses; game: game/ui/ses, installed by kit-kur), so the
    // files live in one place only (v3.2: the ses/ mirror inside the skin folder is gone); names = Arayuz.kabuk.SESLER
    sesler: {
      tikla: ['../ses/ui_click.mp3', '../ses/ui_click_2.mp3'],
      acKapa: ['../ses/ui_toggle.mp3', '../ses/ui_toggle_2.mp3', '../ses/ui_toggle_3.mp3'],
      bahisArti: ['../ses/ui_bet_up.mp3', '../ses/ui_bet_up_2.mp3', '../ses/ui_bet_up_3.mp3'],
      bahisEksi: ['../ses/ui_bet_down.mp3', '../ses/ui_bet_down_2.mp3', '../ses/ui_bet_down_3.mp3'],
      spin: ['../ses/ui_spin.mp3', '../ses/ui_spin_2.mp3', '../ses/ui_spin_3.mp3'],
      dur: ['../ses/ui_stop.mp3', '../ses/ui_stop_2.mp3', '../ses/ui_stop_3.mp3'],
      ac: ['../ses/ui_menu_open.mp3', '../ses/ui_menu_open_2.mp3', '../ses/ui_menu_open_3.mp3'],
      kapa: ['../ses/ui_menu_close.mp3', '../ses/ui_menu_close_2.mp3', '../ses/ui_menu_close_3.mp3'],
      onay: ['../ses/ui_buy_confirm.mp3', '../ses/ui_buy_confirm_2.mp3'],
      red: ['../ses/ui_error.mp3', '../ses/ui_error_2.mp3', '../ses/ui_error_3.mp3'],
      uyari: ['../ses/ui_error.mp3', '../ses/ui_error_2.mp3', '../ses/ui_error_3.mp3'],
      secim: ['../ses/ui_click.mp3', '../ses/ui_click_2.mp3', '../ses/ui_click_3.mp3'],
      acilis: ['../ses/ui_stamp.mp3', '../ses/ui_stamp_2.mp3', '../ses/ui_stamp_3.mp3'],
    },
    acilis,
  });
})();
