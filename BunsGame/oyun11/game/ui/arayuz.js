/* ui-core — the shared UI view (brand independent): DOM skeleton, layout, fitting and rendering of every kit screen.
   Pure DOM + CSS (+ one Canvas2D layer for particles); no PixiJS, no game rules, no RGS calls.
     Arayuz.gorunum({...})          a skin registers itself (gorunumler/<ad>/skin.js)        -> SKIN-SOZLESMESI.md
     const ui = Arayuz.kur(host, opts)   builds the UI inside host                           -> API.md
   The view formats money (kits/rgs/money.js, AW.money) and takes every word from metin.js; a skin can change neither.
   The shell logic (RGS, rounds, autoplay, sticky features, count-ups) is kabuk.js and talks to this file only through `ui`. */
(function (root) {
  'use strict';
  const A = root.Arayuz || (root.Arayuz = {});
  A.surum = '0.3.7';
  const MINFS = 9;                 // smallest text on screen, CSS px (Engine review + owner)
  const doc = root.document;

  // ---------------------------------------------------------------- skins
  const SKIN_KEYS = ['ad', 'surum', 'sablonlar', 'ikonlar', 'rakamAtlasi', 'basliklar', 'hareket', 'sesler', 'acilis', 'taban', 'duzen'];
  const DUZENLER = ['orta', 'yan', 'merkez'];   // bar layout variants the core owns (skin field "duzen": one name or a list; root class ui--<variant>); 'merkez' 0.3.0
  const duzenOf = d => (d === undefined || d === null ? [] : [].concat(d));
  const skins = {};
  A.ihlaller = [];                 // contract violations found at run time (ui-olcum.js reports them as errors)
  const violate = m => { A.ihlaller.push(m); if (root.console) console.warn('[Arayuz] ' + m); };
  A.gorunum = function (def) {
    if (!def || typeof def.ad !== 'string' || !/^[a-z0-9-]+$/.test(def.ad)) throw new Error('Arayuz.gorunum: "ad" (a-z, 0-9, -) is required');
    for (const k of Object.keys(def)) if (!SKIN_KEYS.includes(k)) violate('skin "' + def.ad + '": unknown key "' + k + '" (a skin carries no logic, text or money format)');
    for (const [name, html] of Object.entries(def.sablonlar || {})) {
      if (typeof html !== 'string') { violate('skin template "' + name + '" must be an HTML string'); continue; }
      if (/data-ui=|data-act=|<script|<button|<input|\son\w+=/i.test(html)) violate('skin template "' + name + '" may only hold decoration (no data-ui, data-act, controls or script)');
      const probe = doc.createElement('div'); probe.innerHTML = html;
      if (probe.textContent.trim()) violate('skin template "' + name + '" holds text; every word comes from metin.js');
    }
    for (const d of duzenOf(def.duzen)) if (!DUZENLER.includes(d)) violate('skin "' + def.ad + '": unknown bar layout "' + d + '" (known: ' + DUZENLER.join(', ') + ')');
    skins[def.ad] = def; A.gorunum.son = def.ad;
    return def;
  };
  A.gorunumler = skins;

  // ---------------------------------------------------------------- default icons (a skin replaces them: ikonlar)
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const ICONS = {
    spin: svg('<path d="M19.5 12a7.5 7.5 0 1 1-2.6-5.7"/><path d="M17.5 2.8v4h-4"/>'),
    stop: svg('<rect x="6.5" y="6.5" width="11" height="11" fill="currentColor"/>'),
    auto: svg('<path d="M4.5 11a7.5 7.5 0 0 1 13-4.6"/><path d="M17.8 3v3.8H14"/><path d="M19.5 13a7.5 7.5 0 0 1-13 4.6"/><path d="M6.2 21v-3.8H10"/>'),
    turbo0: svg('<path d="M13 2.5 5.5 13.5H11l-1 8 7.5-11H12z"/>'),
    turbo1: svg('<path d="M13 2.5 5.5 13.5H11l-1 8 7.5-11H12z" fill="currentColor"/>'),
    turbo2: svg('<path d="M9.5 2.5 3 13.5h4.5l-1 8L13 10.5H8.5z" fill="currentColor"/><path d="M17.5 2.5 11 13.5h4.5l-1 8L21 10.5h-4.5z" fill="currentColor"/>'),
    menu: svg('<path d="M4 6.5h16M4 12h16M4 17.5h16"/>'),
    sound: svg('<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>'),
    mute: svg('<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z" fill="currentColor"/><path d="m15.5 9 5 6m0-6-5 6"/>'),
    minus: svg('<path d="M5.5 12h13"/>'),
    plus: svg('<path d="M5.5 12h13M12 5.5v13"/>'),
    skip: svg('<path d="M4.5 5.5v13l8-6.5zM12.5 5.5v13l8-6.5z" fill="currentColor"/>'),
    close: svg('<path d="m6 6 12 12M18 6 6 18"/>'),
    check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    info: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.5v.2"/>'),
  };
  A.IKON_ADLARI = Object.keys(ICONS);

  // ---------------------------------------------------------------- small helpers
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function h(tag, a, kids) {
    const e = doc.createElement(tag);
    if (a) for (const k of Object.keys(a)) {
      const v = a[k]; if (v === undefined || v === null || v === false) continue;
      if (k === 'ui') e.dataset.ui = v; else if (k === 'cls') e.className = v; else if (k === 'act') e.dataset.act = v;
      else if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v; else if (k === 'fit') e.setAttribute('data-ui-fit', v === true ? '' : v);
      else if (k === 'aria') e.setAttribute('aria-label', v); else if (k === 'data') Object.assign(e.dataset, v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    if (tag === 'button' && !e.hasAttribute('type')) e.type = 'button';
    if (kids) for (const c of [].concat(kids)) if (c) e.append(c);
    return e;
  }

  // ---------------------------------------------------------------- the UI
  A.kur = function (host, opts) {
    const o = Object.assign({ gorunum: A.gorunum.son || null, dil: 'en', social: false, currency: 'USD', bayraklar: {}, onAction: null, hareketsiz: false, burst: false }, opts || {});
    const skin = skins[o.gorunum] || { ad: 'yok' };
    // players who ask for reduced motion get the still UI (the same switch the tests use)
    if (!o.hareketsiz && root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) o.hareketsiz = true;
    if (!skins[o.gorunum]) violate('no skin registered under "' + o.gorunum + '"; the UI is shown bare');
    const M = root.AW && root.AW.money;
    if (!M) throw new Error('Arayuz.kur: kits/rgs/money.js (AW.money) must be loaded first');
    let T = A.metin.create({ lang: o.dil, social: o.social, burst: !!o.burst });
    const ui = { gorunum: skin.ad, layout: null, state: {}, open_: {}, T: (k, v) => T(k, v) };
    const rootEl = h('div', { ui: 'root', cls: 'ui ui-skin-' + skin.ad + duzenOf(skin.duzen).filter(d => DUZENLER.includes(d)).map(d => ' ui--' + d).join('') });
    ui.root = rootEl;
    const q = name => rootEl.querySelector('[data-ui="' + name + '"]');
    const qa = name => [...rootEl.querySelectorAll('[data-ui="' + name + '"]')];
    ui.q = q; ui.qa = qa;

    // ---- text, money, icons, painted numbers (the only places they are made) ----
    const fmt = (v, opt) => (opt && opt.cut ? kes(v) : M.format(v, o.currency, opt));
    ui.para = fmt;
    /* kes (0.2.6): the currency's own decimals (USD 2, JPY 0, KWD 3, GC/SC 2), cut toward zero. Used for
       (a) BALANCE AND BET: balance, bet field, bet picker, feature prices, a mode's per-spin amount, balance after, net position
           (Engine Support 30 Nov 2026, Bonelegs + Eye Owe You: "balance and bet amount be displayed with 2 decimal places";
           $123,123.1231 on the balance was flagged). A balance never reads more than it is ($999.9915 -> $999.99).
       (b) a count's running value (0.2.4, owner 28 Nov: "sayarken çok kuruşlu sayıyor"): it never passes the final amount.
       WINS (win field, a count's end, round and bonus totals, big-win card, paytable) keep every decimal: fmt(v) / tutar().
       Done here, not only in money.js, so an older money.js copy in a game cannot bring the long balance back.          */
    const kes = v => {
      const d = M.meta ? M.meta(o.currency).decimals : 2, k = Math.pow(10, 6 - Math.min(6, Math.max(0, d))), n = Math.trunc(Number(v) || 0);
      return M.format(n - n % k, o.currency);
    };
    const sayimPara = kes;
    const tutar = (v, exact) => (exact === false ? sayimPara(v) : fmt(v, { win: true }));
    ui.sayimPara = sayimPara; ui.kesPara = kes;
    // the multiplier line (x1,487.1): never more than 2 decimals, mid-count or not
    const carpan = x => (x ? T('win.x', { x: Number(x).toLocaleString('en-US', { maximumFractionDigits: 2 }) }) : '');
    const deco = e => { const t = skin.sablonlar && skin.sablonlar[e.dataset.ui]; if (t) { const d = h('span', { 'data-ui-deco': true, 'aria-hidden': 'true', html: t }); e.prepend(d); } return e; };
    const el = (tag, name, a, kids) => deco(h(tag, Object.assign({ ui: name }, a), kids));
    function icon(name) {
      const src = (skin.ikonlar && skin.ikonlar[name]) || ICONS[name] || '';
      const e = h('span', { 'data-ui-icon': name, 'aria-hidden': 'true' });
      if (/^\s*</.test(src)) e.innerHTML = src; else if (src) e.append(h('img', { src: base(src), alt: '' }));
      return e;
    }
    const setIcon = (holder, name) => { const cur = holder.querySelector('[data-ui-icon]'); if (cur && cur.dataset.uiIcon === name) return; const n = icon(name); if (cur) cur.replaceWith(n); else holder.append(n); };
    const base = p => (/^(data:|https?:|\/)/.test(p) ? p : (skin.taban || '') + p);
    // painted number: every character must be in the skin's atlas, otherwise the whole text stays live (never half and half)
    // skin.rakamAtlasi is the table itself or the path of its json (fetched once; numbers stay live text until it is there)
    let atlas = skin.rakamAtlasi && skin.rakamAtlasi.glyphs ? skin.rakamAtlasi : null;
    if (typeof skin.rakamAtlasi === 'string' && root.fetch) root.fetch(base(skin.rakamAtlasi)).then(r => r.json()).then(j => {
      if (!j || !j.glyphs || !j.line) throw new Error('no glyphs');
      j.image = new URL(j.image, new URL(base(skin.rakamAtlasi), root.location.href)).href;      // the image sits next to its json
      // the atlas arrived: numbers are painted again in place. The DOM is NOT rebuilt (that wiped a brand opening still playing in intro-brand)
      const im = new Image(); im.onload = () => { atlas = j; rootEl.querySelectorAll('[data-ui]').forEach(e => { e._t = undefined; }); renderBar(); for (const n of Object.keys(ui.open_)) S[n].render(ui.open_[n]); relayout(); }; im.src = base(j.image);
    }).catch(e => violate('skin "' + skin.ad + '": rakamAtlasi could not be loaded (' + e.message + ')'));
    /* 0.3.6 (BG30 audit, "$2.4 1"): a finished amount is set with proportional spacing from the glyphs' ink (rakam.json "ink":
       [left, width], kits/tools/rakam-murekkep.py): each glyph's box shrinks to ink + gap (gap = the median adv - ink of the digits),
       never grows, and the ink sits in the middle of it. While a number counts it keeps the fixed (tabular) spacing, so it does
       not shiver; the switch lands on the count's final hit. An atlas without "ink" (Burst, older skins) is set as before. */
    let aralik;
    function inkAralik() {
      if (aralik !== undefined) return aralik;
      const d = '0123456789'.split('').map(c => atlas.glyphs[c]).filter(g => g && g.ink && g.adv !== undefined).map(g => g.adv - g.ink[1]).sort((a, b) => a - b);
      return (aralik = d.length ? (d[(d.length - 1) >> 1] + d[d.length >> 1]) / 2 : null);
    }
    function paint(text, use, oransal) {
      if (!atlas || (atlas.use && use && !atlas.use.includes(use))) return null;
      const L = atlas.line, gap = oransal ? inkAralik() : null; let out = '';
      for (const ch of String(text)) {
        const g = atlas.glyphs[ch]; if (!g) return null;
        const adv = g.adv === undefined ? g.w : g.adv; let m = '0 ' + ((adv - (g.w || 0)) / 2 / L).toFixed(4) + 'em';
        if (!g.w) { out += '<i style="width:' + (adv / L).toFixed(4) + 'em"></i>'; continue; }
        if (gap !== null && g.ink && g.ink[1] + gap < adv) {
          const kutu = g.ink[1] + gap, sol = kutu / 2 - g.ink[0] - g.ink[1] / 2;
          m = '0 ' + ((kutu - g.w - sol) / L).toFixed(4) + 'em 0 ' + (sol / L).toFixed(4) + 'em';      // top right bottom left
        }
        const pos = (-g.x / L).toFixed(4) + 'em ' + (-g.y / L).toFixed(4) + 'em', size = (atlas.width / L).toFixed(4) + 'em ' + (atlas.height / L).toFixed(4) + 'em', url = 'url(' + base(atlas.image) + ')';
        out += atlas.mode === 'mask'
          ? '<i style="width:' + (g.w / L).toFixed(4) + 'em;margin:' + m + ';-webkit-mask-image:' + url + ';mask-image:' + url + ';-webkit-mask-position:' + pos + ';mask-position:' + pos + ';-webkit-mask-size:' + size + ';mask-size:' + size + '"></i>'
          : '<i style="width:' + (g.w / L).toFixed(4) + 'em;margin:' + m + ';background-image:' + url + ';background-position:' + pos + ';background-size:' + size + '"></i>';
      }
      return '<span class="ui-num' + (atlas.mode === 'mask' ? ' ui-num--mask' : '') + '" aria-hidden="true">' + out + '</span>';
    }
    // puts an amount (or any short number text) into an element: painted when the atlas covers it, live text otherwise
    function num(e, text, use) {
      // 0.3.6: a moment amount (big win, bonus total) is proportional once it no longer counts; the bar and prices stay tabular
      const oransal = use === 'moment' && !!atlas && !(e && e.closest && e.closest('.is-counting'));
      if (!e || (e._t === text && e._o === oransal)) return e;
      e._o = oransal;
      // a value that changes gets .is-bump for a moment (the skin animates it)
      if (e._t !== undefined && e._t !== '' && text !== '' && !o.hareketsiz && e.classList.contains('ui-value')) { e.classList.add('is-bump'); clearTimeout(e._b); e._b = setTimeout(() => e.classList.remove('is-bump'), 320); }
      e._t = text;
      const p = paint(text, use, oransal);
      if (p) { e.innerHTML = p; e.setAttribute('aria-label', text); e.classList.add('is-painted'); }
      else { e.textContent = text; e.removeAttribute('aria-label'); e.classList.remove('is-painted'); }
      return e;
    }
    ui.rakam = num;
    /* own (optional): the game's own title for this slot (oyun.basliklar[tier] on the big-win card): a picture path
       ('assets/ui/t_big.webp'), { src, w, h, metin } or plain text. Without it: the skin's painted title, else the kit's text. */
    function title(e, key, own) {
      const t = skin.basliklar && (skin.basliklar[T.lang] || (T.lang === 'en' ? skin.basliklar : null)), id = key.split('.')[1], b = t && t[id];
      e.textContent = '';
      if (own) {
        const o = typeof own === 'string' ? (/^data:image\/|\.(webp|png|svg|jpe?g|avif)(\?.*)?$/i.test(own) ? { src: own } : { metin: own }) : own;
        e.classList.toggle('is-own', true);
        if (o.src) { e.append(h('img', { src: o.src, alt: o.metin || T(key), draggable: 'false', style: o.w && o.h ? 'aspect-ratio:' + o.w + '/' + o.h : null })); return; }
        if (o.metin) { e.textContent = o.metin; return; }
      }
      e.classList.remove('is-own');
      if (b && b.src) e.append(h('img', { src: base(b.src), alt: T(key), style: b.w && b.h ? 'aspect-ratio:' + b.w + '/' + b.h : null })); else e.textContent = T(key);
    }
    const img = src => (src ? h('img', { src, alt: '', draggable: 'false' }) : null);

    // ---- build: the bar ----
    const field = (name, key, btn) => el(btn ? 'button' : 'div', name, { cls: 'ui-field', act: btn || undefined, aria: btn ? T('aria.bet') : undefined }, [
      el('span', name + '-label', { cls: 'ui-label', html: T(key) }),
      el('b', name + '-value', { cls: 'ui-value', fit: true })]);
    function buildBar() {
      return el('div', 'bar', { role: 'group' }, [
        el('button', 'bar-buy', { act: 'buy', aria: T('aria.buy') }, [el('span', 'bar-buy-label', { fit: 'box', html: T('bar.buy') }), el('span', 'bar-buy-state', { text: T('bar.on') })]),
        el('div', 'bar-fs', null, [el('span', 'bar-fs-label', { cls: 'ui-label', text: T('bar.fs') }), el('b', 'bar-fs-value', { fit: true })]),
        el('div', 'bar-plate-a', null, [
          el('div', 'bar-sys', { cls: 'ui-col' }, [
            el('button', 'bar-menu', { cls: 'ui-up', act: 'menu', aria: T('aria.menu') }, icon('menu')),
            el('button', 'bar-sound', { cls: 'ui-dn', act: 'sound', aria: T('aria.sound') }, icon('sound'))]),
          el('div', 'bar-money', null, [field('bar-balance', 'bar.balance'), field('bar-win', 'bar.win'), field('bar-total', 'bar.total')])]),
        el('div', 'bar-plate-b', null, [
          field('bar-bet', 'bar.bet', 'betPick'),
          el('div', 'bar-steps', { cls: 'ui-col' }, [
            el('button', 'bar-bet-plus', { cls: 'ui-up', act: 'betUp', aria: T('aria.betUp') }, icon('plus')),
            el('button', 'bar-bet-minus', { cls: 'ui-dn', act: 'betDown', aria: T('aria.betDn') }, icon('minus'))])]),
        el('button', 'bar-spin', { act: 'spin', aria: T('aria.spin') }, [icon('spin'), el('i', 'bar-spin-count')]),
        el('div', 'bar-aux', { cls: 'ui-col' }, [
          el('button', 'bar-auto', { cls: 'ui-up', act: 'auto', aria: T('aria.auto') }, icon('auto')),
          el('button', 'bar-skip', { cls: 'ui-up', act: 'skip', aria: T('aria.skip') }, icon('skip')),
          el('button', 'bar-turbo', { cls: 'ui-dn', act: 'turbo', aria: T('aria.turbo') }, icon('turbo0'))]),
      ]);
    }

    // ---- build: sheets and moments. Each screen: { el, render(data), modal, dismiss } ----
    const S = {};
    const sheet = (name, panelCls, kids, extra) => el('div', name, Object.assign({ cls: 'ui-sheet', hidden: true, role: 'dialog', 'aria-modal': 'true' }, extra),
      el('div', name + '-panel', { cls: 'ui-panel ' + (panelCls || ''), tabindex: '-1' }, kids));
    const closeBtn = of => el('button', of + '-close', { cls: 'ui-x', act: 'close', data: { of }, aria: T('aria.close') }, icon('close'));
    const head = (name, key, more) => el('div', name + '-head', { cls: 'ui-head' }, [el('h2', name + '-title', { cls: 'ui-title', html: T(key) })].concat(more || [], [closeBtn(name)]));
    const btn = (name, a, key) => el('button', name, Object.assign({ cls: 'ui-btn' }, a), h('span', { fit: true, html: key ? T(key) : '' }));
    const label = (name, html) => { q(name).querySelector('span:not([data-ui-deco])').innerHTML = html; };
    const stepper = (name, down, up) => el('div', name, { cls: 'ui-stepper' }, [
      el('button', name + '-minus', { act: down, aria: T('aria.betDn') }, icon('minus')),
      el('div', name + '-field', { cls: 'ui-field' }, [el('span', name + '-label', { cls: 'ui-label', text: T('bar.bet') }), el('b', name + '-value', { cls: 'ui-value', fit: true })]),
      el('button', name + '-plus', { act: up, aria: T('aria.betUp') }, icon('plus'))]);

    // feature menu: data { bet, canBetUp, canBetDown, items: [{ id, kind: 'buy'|'toggle', name, desc, vol 1-5, price, art, on, low, disabled }] }
    S.buy = { modal: true, dismiss: true,
      build: () => sheet('buy', 'ui-panel--wide', [head('buy', 'buy.title', stepper('buy-bet', 'betDown', 'betUp')), el('p', 'buy-sub', { cls: 'ui-small', html: T('buy.sub') }), el('div', 'buy-list', { 'data-ui-govde': true })]),
      render(d) {
        num(q('buy-bet-value'), kes(d.bet), 'price');
        q('buy-bet-minus').disabled = !d.canBetDown; q('buy-bet-plus').disabled = !d.canBetUp;
        const list = q('buy-list'), n = d.items.length; list.textContent = '';
        list.dataset.n = n;
        list.style.setProperty('--cols', ui.layout === 'mini' ? (n <= 3 ? n : n === 4 ? 2 : Math.ceil(n / 2)) : n);
        for (const it of d.items) {
          const lowNow = it.low && !it.on, label = it.on ? 'buy.off' : lowNow ? 'buy.low' : it.kind === 'toggle' ? 'buy.on' : 'buy.buy';
          const vol = el('span', 'buy-item-vol', { role: 'img', aria: T('vol.label') + ': ' + T('vol.' + it.vol), data: { level: it.vol } }, [1, 2, 3, 4, 5].map(i => h('i', { cls: i <= it.vol ? 'is-on' : '' })));
          list.append(el('div', 'buy-item', { cls: (it.on ? 'is-on ' : '') + (lowNow ? 'is-low ' : '') + (it.disabled ? 'is-disabled' : ''), data: { id: it.id, kind: it.kind } }, [
            el('span', 'buy-item-art', null, img(it.art)),
            el('h3', 'buy-item-name', { fit: true, text: it.name }), vol,
            el('p', 'buy-item-desc', { text: it.desc }),
            num(el('b', 'buy-item-price', { fit: true }), kes(it.price), 'price'),
            el('button', 'buy-item-action', { cls: 'ui-btn', act: it.on ? 'featureOff' : it.kind === 'toggle' ? 'featureAsk' : 'buyAsk', data: { id: it.id }, disabled: (lowNow || it.disabled) ? true : undefined }, h('span', { fit: true, html: T(label, { price: kes(it.price) }) }))]));      // 0.3.0: the Burst layer says "PLAY $100.00"
        }
      } };

    // confirmation: data { id, kind, name, desc, art, price, balanceAfter, sticky }
    S.confirm = { modal: true, dismiss: true,
      build: () => sheet('confirm', '', [
        el('span', 'confirm-art'), el('h2', 'confirm-name', { cls: 'ui-title', fit: true }), el('p', 'confirm-question'), el('p', 'confirm-desc', { cls: 'ui-small' }), el('p', 'confirm-note', { cls: 'ui-small' }),
        el('div', 'confirm-money', null, [
          el('div', 'confirm-price-row', { cls: 'ui-kv' }, [el('span', 'confirm-price-label'), el('b', 'confirm-price', { fit: true })]),
          el('div', 'confirm-after-row', { cls: 'ui-kv' }, [el('span', 'confirm-after-label', { text: T('cf.after') }), el('b', 'confirm-after', { fit: true })])]),
        el('div', 'confirm-btns', { cls: 'ui-btns' }, [btn('confirm-cancel', { act: 'confirmCancel' }, 'cf.cancel'), btn('confirm-ok', { act: 'confirmOk' }, 'cf.confirm')])]),
      render(d) {
        const art = q('confirm-art'); art.textContent = ''; if (d.art) art.append(img(d.art)); art.hidden = !d.art;
        q('confirm-name').textContent = d.name; q('confirm-question').innerHTML = T(d.kind === 'toggle' ? 'cf.activate' : 'cf.buy');
        q('confirm-desc').textContent = d.desc || ''; q('confirm-desc').hidden = !d.desc;
        q('confirm-note').innerHTML = d.sticky ? T('cf.sticky') : ''; q('confirm-note').hidden = !d.sticky;
        q('confirm-price-label').innerHTML = T(d.kind === 'toggle' ? 'cf.perSpin' : 'cf.cost');
        num(q('confirm-price'), kes(d.price), 'price'); num(q('confirm-after'), kes(d.balanceAfter), 'price');
        q('confirm-ok').dataset.id = d.id;
      } };

    // replay card: data { mode, bet, costMultiplier, payoutMultiplier (hundredths), done }; amounts are never rounded
    S.replay = { modal: true,
      build: () => sheet('replay', '', [el('h2', 'replay-title', { cls: 'ui-title', html: T('rp.title') }), el('div', 'replay-rows', { 'data-ui-govde': true }),
        el('div', 'replay-btns', { cls: 'ui-btns' }, btn('replay-start', { act: 'replayStart' })), el('p', 'replay-note', { html: T('rp.note') })]),
      render(d) {
        const full = v => fmt(v, { full: true }), cost = M.cost(d.bet, d.costMultiplier), win = M.payout(d.bet, d.payoutMultiplier);
        const rows = [['mode', 'rp.mode', d.mode], ['bet', 'rp.bet', full(d.bet)], ['cost', 'rp.cost', trimX(d.costMultiplier)], ['real', 'rp.real', full(cost), 1],
          ['pm', 'rp.pm', trimX(d.payoutMultiplier / 100)], ['win', 'rp.win', full(win), 1]];
        const box = q('replay-rows'); box.textContent = '';
        for (const [id, key, val, strong] of rows) box.append(el('div', 'replay-row', { cls: 'ui-kv' + (strong ? ' is-strong' : ''), data: { row: id } }, [
          el('span', 'replay-row-label', { html: T(key) }), el('b', 'replay-row-value', { fit: true, text: val })]));
        label('replay-start', T(d.done ? 'rp.again' : 'rp.play'));
      } };
    const trimX = v => (Math.round(v * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '×';

    // settings: data { muted, music 0-100, sfx 0-100, turbo 0-2, quick, lang, langs: [], version }
    const row = (name, key, ctl) => el('div', name, { cls: 'ui-row' }, [el('span', name + '-label', { cls: 'ui-row-label', html: T(key) }), h('span', { cls: 'ui-row-ctl' }, ctl)]);
    const toggle = (name, key) => el('button', name + '-toggle', { cls: 'ui-toggle', act: 'set', data: { key }, role: 'switch' });
    const range = (name, key) => el('input', name + '-range', { type: 'range', min: '0', max: '100', step: '1', 'data-key': key, 'aria-label': T('set.' + key) });
    S.settings = { modal: true, dismiss: true,
      build: () => sheet('settings', '', [head('settings', 'set.title'), el('div', 'settings-rows', { 'data-ui-govde': true }, [
        row('settings-sound', 'set.sound', toggle('settings-sound', 'sound')),
        row('settings-music', 'set.music', range('settings-music', 'music')),
        row('settings-sfx', 'set.sfx', range('settings-sfx', 'sfx')),
        row('settings-turbo', 'set.turbo', el('span', 'settings-turbo-seg', { cls: 'ui-seg' }, [0, 1, 2].map(i => el('button', 'settings-turbo-opt', { act: 'set', data: { key: 'turbo', value: i } }, h('span', { text: T('speed.' + i).replace(/ turbo$/i, '') }))))),
        row('settings-quick', 'set.quick', toggle('settings-quick', 'quick')),
        row('settings-lang', 'set.lang', el('span', 'settings-lang-seg', { cls: 'ui-seg' }))]),
      el('div', 'settings-foot', null, [el('span', 'settings-version'), btn('settings-rules', { act: 'rules' }, 'set.rules')])]),
      render(d) {
        const tg = (n, on) => { const b = q(n + '-toggle'); b.classList.toggle('is-on', !!on); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.dataset.value = on ? '0' : '1'; b.textContent = T(on ? 'set.on' : 'set.off'); };
        tg('settings-sound', !d.muted); tg('settings-quick', d.quick);
        q('settings-music-range').value = d.music; q('settings-sfx-range').value = d.sfx;
        qa('settings-turbo-opt').forEach(b => { const on = +b.dataset.value === d.turbo, off = (+b.dataset.value === 1 && o.bayraklar.turbo === false) || (+b.dataset.value === 2 && (o.bayraklar.turbo === false || o.bayraklar.superTurbo === false)); b.classList.toggle('is-on', on); b.disabled = off; });
        const seg = q('settings-lang-seg'); seg.textContent = '';
        for (const l of d.langs || [T.lang]) seg.append(el('button', 'settings-lang-opt', { cls: l === d.lang ? 'is-on' : '', act: 'set', data: { key: 'lang', value: l } }, h('span', { text: l.toUpperCase() })));
        q('settings-lang').hidden = T.social || (d.langs || []).length < 2;
        q('settings-version').textContent = d.version ? T('rules.version', { v: d.version }) : '';
      } };

    // game info: data { bet, version, maxWin, sections: [{ id: how|pay|feat|modes|keys|gen, blocks: [...] }], modes: [{ name, cost, rtp, max }] }
    // block types: { tip:'metin', html } { tip:'odeme', semboller:[{ ad, gorsel, odemeler:{ '5': x100 } }] } { tip:'ozellik', gorsel, ad, html } { tip:'modlar' } { tip:'tuslar' } { tip:'yasal' }
    S.rules = { modal: true, dismiss: true,
      build: () => sheet('rules', 'ui-panel--wide', [head('rules', 'rules.title'), el('div', 'rules-nav', { role: 'tablist' }), el('div', 'rules-body', { 'data-ui-scroll': 'y', tabindex: '0' })]),
      render(d) {
        const nav = q('rules-nav'), body = q('rules-body'); nav.textContent = ''; body.textContent = '';
        const KEYS = [['spin', 'spin'], ['plus', 'bet'], ['auto', 'auto'], ['turbo1', 'turbo'], ['info', 'buy'], ['skip', 'skip'], ['menu', 'menu'], ['sound', 'sound']];
        for (const s of d.sections) {
          nav.append(el('button', 'rules-tab', { act: 'rulesTab', data: { sec: s.id }, role: 'tab' }, h('span', { html: T('rules.tab.' + s.id) || s.id })));
          const sec = el('section', 'rules-section', { data: { sec: s.id } }, el('h3', 'rules-h', { html: s.baslik || T('rules.tab.' + s.id) }));
          for (const b of s.blocks || []) {
            if (b.tip === 'metin') sec.append(el('p', 'rules-p', { html: b.html }));
            else if (b.tip === 'odeme') {
              sec.append(el('p', 'rules-p', { cls: 'ui-small', html: T('rules.paysAt', { bet: kes(d.bet) }) }));
              sec.append(el('div', 'rules-pay', null, b.semboller.map(sy => el('div', 'rules-pay-item', null, [
                el('span', 'rules-pay-img', null, img(sy.gorsel)),
                el('div', 'rules-pay-rows', null, [el('span', 'rules-pay-name', { fit: true, text: sy.ad })].concat(Object.keys(sy.odemeler).sort((a, c) => parseFloat(c) - parseFloat(a)).map(n =>
                  el('div', 'rules-pay-row', { cls: 'ui-kv' }, [el('span', 'rules-pay-n', { text: n }), el('b', 'rules-pay-amt', { fit: true, text: fmt(M.payout(d.bet, sy.odemeler[n]), { win: true }) })]))))]))));
            } else if (b.tip === 'ozellik') sec.append(el('div', 'rules-feature', null, [el('span', 'rules-feature-img', null, img(b.gorsel)),
              h('div', null, [el('div', 'rules-feature-name', { text: b.ad }), el('p', 'rules-p', { html: b.html })])]));
            else if (b.tip === 'modlar') {
              const g = el('div', 'rules-modes'); sec.append(g);
              [['name', 'rules.mode'], ['cost', 'rules.cost'], ['rtp', 'rules.rtp'], ['max', 'rules.max']].forEach(([c, k]) => g.append(el('span', 'rules-modes-h', { cls: 'ui-label', data: { col: c }, html: T(k) })));
              for (const m of d.modes) {
                g.append(el('span', 'rules-mode-name', { data: { col: 'name' }, text: m.name }), el('span', 'rules-mode-cost', { data: { col: 'cost' }, text: T('rules.maxX', { x: trimX(m.cost).slice(0, -1) }) }),
                  el('span', 'rules-mode-rtp', { data: { col: 'rtp' }, text: m.rtp }), el('span', 'rules-mode-max', { data: { col: 'max' }, text: T('rules.maxX', { x: Number(m.max).toLocaleString('en-US') }) }));
              }
              sec.append(el('p', 'rules-p', { html: T('rules.maxwin', { max: Number(d.maxWin).toLocaleString('en-US') }) }));
            } else if (b.tip === 'tuslar') for (const [ic, k] of KEYS) sec.append(el('div', 'rules-key', null, [icon(ic), el('p', 'rules-p', { html: T('rules.keys.' + k) })]));
            else if (b.tip === 'yasal') sec.append(el('p', 'rules-foot', { html: T('rules.disc') }), el('p', 'rules-version', { cls: 'ui-small', text: T('rules.version', { v: d.version }) }));
          }
          body.append(sec);
        }
        markTab(d.sections[0] && d.sections[0].id);
      } };
    const markTab = id => qa('rules-tab').forEach(t => { const on = t.dataset.sec === id; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });

    // intro: data { phase: 'brand'|'game', logo, panels: [{ img, title, text }], progress 0-1, ready }
    S.intro = { modal: true, top: true,
      build: () => el('div', 'intro', { hidden: true, act: 'introContinue' }, [el('div', 'intro-brand'), el('div', 'intro-game', null, [
        el('div', 'intro-logo'), el('div', 'intro-panels'),
        el('div', 'intro-foot', null, [el('div', 'intro-progress', { role: 'progressbar' }, el('i', 'intro-progress-fill', { style: 'display:block' })), el('span', 'intro-status', { text: T('intro.loading') }),
          el('button', 'intro-continue', { act: 'introContinue' }, h('span', { html: T('intro.continue') }))])])]),
      render(d) {
        const e = q('intro'); e.classList.toggle('is-brand', d.phase === 'brand'); e.classList.toggle('is-ready', !!d.ready);
        const logo = q('intro-logo'); if (logo._s !== d.logo) { logo._s = d.logo; logo.textContent = ''; if (d.logo) logo.append(img(d.logo)); }
        const box = q('intro-panels'); if (box._d !== d.panels) { box._d = d.panels; box.textContent = ''; box.style.setProperty('--cols', (d.panels || []).length || 1);
          for (const p of d.panels || []) box.append(el('div', 'intro-panel', null, [el('span', 'intro-panel-img', null, img(p.img)), el('h3', 'intro-panel-title', { text: p.title }), el('p', 'intro-panel-text', { text: p.text })])); }
        q('intro-progress-fill').parentElement.style.setProperty('--p', clamp(d.progress || 0, 0, 1)); q('intro-progress').setAttribute('aria-valuenow', Math.round((d.progress || 0) * 100));
        if (d.status) q('intro-status').textContent = d.status;
      } };

    // big win: data { tier: big|mega|epic|max, amount, mult }  (the shell counts: ui.update('bigwin', { amount, tier }))
    S.bigwin = { moment: true,
      build: () => el('div', 'bigwin', { cls: 'ui-moment', hidden: true, act: 'continue', data: { of: 'bigwin' } }, [el('div', 'bigwin-title'), el('div', 'bigwin-amount', { fit: true }), el('div', 'bigwin-mult'), el('div', 'bigwin-hint', { html: T('win.tap') })]),
      render(d) {
        const e = q('bigwin'), own = d.basliklar && d.basliklar[d.tier], k = d.tier + (own ? '|' + JSON.stringify(own) : '');
        if (e.dataset.titleKey !== k) { e.dataset.tier = d.tier; e.dataset.titleKey = k; title(q('bigwin-title'), 'win.' + d.tier, own); }
        e.classList.toggle('is-counting', !!d.counting);
        num(q('bigwin-amount'), tutar(d.amount, d.exact), 'moment');
        q('bigwin-mult').textContent = carpan(d.mult);
      } };

    // bonus intro card: data { id, name, rule, spins, art }
    S.bonusintro = { moment: true, card: true,
      build: () => el('div', 'bonusintro', { cls: 'ui-moment', hidden: true }, [el('div', 'bonusintro-panel', { cls: 'ui-card' }, [el('span', 'bonusintro-art'), el('h2', 'bonusintro-name', { fit: true }), el('p', 'bonusintro-rule'),
        el('div', 'bonusintro-spins', null, [el('b', 'bonusintro-spins-value'), el('span', 'bonusintro-spins-label', { html: T('bonus.spins') })]), btn('bonusintro-go', { act: 'continue', data: { of: 'bonusintro' } }, 'bonus.start')]),
        // 0.3.1: the game's own intro scene (oyun.bonusGiris): the card steps aside, this full-size tap layer stays; its hint shows once the scene is ready
        el('div', 'bonusintro-tap', { act: 'continue', data: { of: 'bonusintro' } }, el('span', 'bonusintro-hint', { html: T('win.tap') }))]),
      render(d) {
        q('bonusintro').dataset.id = d.id || ''; const art = q('bonusintro-art'); art.textContent = ''; if (d.art) art.append(img(d.art)); art.hidden = !d.art;
        q('bonusintro-name').textContent = d.name; q('bonusintro-rule').innerHTML = d.rule || ''; num(q('bonusintro-spins-value'), String(d.spins), 'moment'); q('bonusintro-spins').hidden = !d.spins || !!o.burst;      // 0.3.0: a Burst special round has no free-spin count
        q('bonusintro').classList.toggle('is-counting', !!d.counting);      // the shell counts the spins up (0.2.3); the skin pops the number when it stops
        q('bonusintro').classList.toggle('is-sahne', !!d.sahne); q('bonusintro').classList.toggle('is-hazir', !!d.hazir);      // 0.3.1: the game's own scene, and its held frame
      } };

    // bonus total card: data { id, name, amount, mult, capped }
    S.bonustotal = { moment: true, card: true,
      build: () => el('div', 'bonustotal', { cls: 'ui-moment', hidden: true }, [el('div', 'bonustotal-panel', { cls: 'ui-card' }, [el('div', 'bonustotal-name', { fit: true }), el('div', 'bonustotal-title'),
        el('div', 'bonustotal-amount', { fit: true }), el('div', 'bonustotal-mult'), btn('bonustotal-go', { act: 'continue', data: { of: 'bonustotal' } }, 'bonus.continue')]),
        // 0.3.3: the game's own count scene (oyun.sayimSahnesi): the card's box steps aside, the amount stays as text, this tap layer covers the screen
        el('div', 'bonustotal-tap', { act: 'continue', data: { of: 'bonustotal' } }, el('span', 'bonustotal-hint', { html: T('win.tap') }))]),
      render(d) {
        q('bonustotal').dataset.id = d.id || ''; q('bonustotal').classList.toggle('is-max', !!d.capped); q('bonustotal').classList.toggle('is-counting', !!d.counting);
        // 0.3.3: scene mode (is-sahne) and its step: giris (the way in: no amount yet), say (counting), hazir (held: the hint shows)
        const bt = q('bonustotal'); bt.classList.toggle('is-sahne', !!d.sahne); bt.classList.toggle('is-giris', d.asama === 'giris'); bt.classList.toggle('is-hazir', d.asama === 'hazir');
        if (d.yer) bt.style.setProperty('--ui-sahne-y', String(d.yer)); else bt.style.removeProperty('--ui-sahne-y');
        q('bonustotal-name').textContent = d.name || ''; title(q('bonustotal-title'), d.capped && !d.counting ? 'win.max' : 'win.total');      // 0.3.4: MAX WIN once the count reached it
        num(q('bonustotal-amount'), tutar(d.amount, d.exact), 'moment'); q('bonustotal-mult').textContent = carpan(d.mult);
      } };

    // mystery opening card: data { outcomes: [{ id, name, share (percent), art, blank, top }], picked: id|null, lit: id|null, rolling }
    // 0.2.3: the cards are built once per outcome list; the shell's roulette light (lit) and the result only move classes:
    // card .is-lit (the light is on it), .is-picked / .is-out / .is-blank, .is-top (the drawn card is the top outcome);
    // card root .is-rolling (light running), .is-open-result, .is-top-result, .is-blank-result
    S.mystery = { moment: true, card: true,
      build: () => el('div', 'mystery', { cls: 'ui-moment', hidden: true }, el('div', 'mystery-panel', { cls: 'ui-card' }, [el('h2', 'mystery-title', { html: T('my.title') }), el('div', 'mystery-cards', { 'data-ui-govde': true }),
        el('p', 'mystery-result'), btn('mystery-go', { act: 'continue', data: { of: 'mystery' } }, 'bonus.continue')])),
      render(d) {
        const box = q('mystery-cards'), key = JSON.stringify(d.outcomes.map(c => [c.id, c.name, c.share, c.art, !!c.blank]));
        if (box._key !== key || box.children.length !== d.outcomes.length) {
          box.textContent = ''; box._key = key; box.style.setProperty('--cols', d.outcomes.length);
          for (const c of d.outcomes) box.append(el('div', 'mystery-card', { cls: c.blank ? 'is-blank' : '', data: { id: c.id } }, [
            el('span', 'mystery-card-art', null, img(c.art)), el('span', 'mystery-card-name', { text: c.blank ? T('my.blank') : c.name }), el('b', 'mystery-card-share', { text: T('my.share', { p: c.share }) })]));
        }
        let pickedName = '', top = false, blank = false;
        d.outcomes.forEach((c, i) => {
          const e = box.children[i], on = !!d.picked && d.picked === c.id;
          if (on) { pickedName = c.blank ? T('my.blank') : c.name; top = !!c.top && !c.blank; blank = !!c.blank; }
          e.classList.toggle('is-picked', on); e.classList.toggle('is-out', !!d.picked && !on); e.classList.toggle('is-blank', !!c.blank);
          e.classList.toggle('is-lit', !d.picked && !!d.lit && d.lit === c.id); e.classList.toggle('is-top', on && !!c.top && !c.blank);
        });
        const m = q('mystery'), res = q('mystery-result');
        m.classList.toggle('is-open-result', !!d.picked); m.classList.toggle('is-rolling', !d.picked && !!d.rolling);
        m.classList.toggle('is-top-result', top); m.classList.toggle('is-blank-result', blank);
        const txt = d.picked ? T('my.result', { name: pickedName }) : T(d.rolling ? 'my.roll' : 'my.wait');
        if (res._t !== txt) { res.innerHTML = txt; res._t = txt; }
        q('mystery-go').disabled = !d.picked;
      } };

    // autoplay picker: data { counts: [10, 25, ...], selected, stopOnBonus }
    S.auto = { modal: true, dismiss: true,
      build: () => sheet('auto', '', [head('auto', 'auto.title'), el('p', 'auto-pick', { cls: 'ui-small', html: T('auto.pick') }), el('div', 'auto-grid', { cls: 'ui-grid', 'data-ui-govde': true }),
        el('label', 'auto-stop', null, [h('input', { type: 'checkbox', 'data-ui': 'auto-stop-box', 'data-key': 'autoStopBonus' }), el('span', 'auto-stop-label', { html: T('auto.stopBonus') })]),
        el('div', 'auto-btns', { cls: 'ui-btns' }, btn('auto-start', { act: 'autoStart' }, 'auto.go'))]),
      render(d) {
        const g = q('auto-grid'); g.textContent = '';
        for (const n of d.counts) g.append(el('button', 'auto-count', { cls: n === d.selected ? 'is-on' : '', act: 'autoCount', data: { value: n } }, h('span', { text: n === Infinity ? T('auto.inf') : String(n) })));
        q('auto-stop-box').checked = !!d.stopOnBonus; q('auto-start').disabled = !d.selected; q('auto-start').dataset.value = d.selected || '';
      } };

    // bet picker: data { levels: [atomic], current }
    S.bet = { modal: true, dismiss: true,
      build: () => sheet('bet', '', [head('bet', 'bet.choose'), el('div', 'bet-grid', { cls: 'ui-grid', 'data-ui-govde': true })]),
      render(d) {
        const g = q('bet-grid'); g.textContent = '';
        for (const v of d.levels) g.append(el('button', 'bet-level', { cls: v === d.current ? 'is-on' : '', act: 'betLevel', data: { value: v } }, num(h('span', { 'data-ui-fit': '' }), kes(v), 'price')));
      } };

    // fatal error card: data { title, text, action }
    S.error = { modal: true, top: true,
      build: () => sheet('error', '', [el('h2', 'error-title', { cls: 'ui-title' }), el('p', 'error-text'), el('div', 'error-btns', { cls: 'ui-btns' }, btn('error-action', { act: 'reload' }))], { role: 'alertdialog' }),
      render(d) { q('error-title').innerHTML = d.title || T('fatal.title'); q('error-text').textContent = d.text || T('err.unknown'); label('error-action', d.action || T('fatal.reload')); } };
    ui.EKRANLAR = Object.keys(S);

    function build() {
      rootEl.textContent = ''; rootEl.lang = T.lang;
      rootEl.append(
        el('div', 'jur', { hidden: true }, [el('span', 'jur-rtp'), el('span', 'jur-session'), el('span', 'jur-net')]),
        S.bigwin.el = S.bigwin.build(), S.bonusintro.el = S.bonusintro.build(), S.bonustotal.el = S.bonustotal.build(), S.mystery.el = S.mystery.build(),
        h('canvas', { 'data-ui': 'fx', 'aria-hidden': 'true' }), buildBar(),
        el('div', 'toast', { role: 'status', 'aria-live': 'polite' }, el('span', 'toast-text', { hidden: true })));
      for (const k of ['buy', 'confirm', 'replay', 'settings', 'rules', 'auto', 'bet', 'intro', 'error']) rootEl.append(S[k].el = S[k].build());
    }

    // ---- bar state ----
    const st = ui.state = { balance: 0, win: 0, total: 0, bet: 0, spinning: false, auto: 0, turbo: 0, muted: false, bonus: null, feature: null,
      canBetUp: true, canBetDown: true, locked: false, replay: false, jur: null, secim: null, eylem: null, best: null, canli: null };
    const cls = (c, on) => rootEl.classList.toggle(c, !!on);
    function renderBar() {
      const f = o.bayraklar;
      cls('is-bonus', st.bonus); cls('is-spinning', st.spinning); cls('is-auto', st.auto > 0); cls('is-turbo1', st.turbo === 1); cls('is-turbo2', st.turbo === 2);
      cls('is-muted', st.muted); cls('is-feature', st.feature); cls('is-locked', st.locked); cls('is-replay', st.replay); cls('is-social', T.social); cls('has-win', st.win > 0);
      cls('no-buy', f.buy === false); cls('no-turbo', f.turbo === false); cls('no-auto', f.auto === false); cls('is-burst', !!o.burst);
      // 0.3.2: winGizli / totalGizli: the field is empty while a count card shows the amount (the card is the only amount on screen)
      num(q('bar-balance-value'), kes(st.balance), 'bar'); num(q('bar-win-value'), !st.winGizli && st.win > 0 ? tutar(st.win, st.winExact) : '', 'bar');
      num(q('bar-total-value'), st.totalGizli ? '' : tutar(st.total || 0, st.totalExact), 'bar');
      /* 0.2.5: while a sticky mode is on (ante, Mystery, a one-spin buy kept on) BET shows what one spin really costs
         (base bet x mode cost = st.feature.cost, the same amount the balance drops by); off: the base bet again */
      /* 0.3.0 (Burst): with the player's choice (st.secim) BET shows what the next round really costs (the choice's mode cost x the base bet;
         with the ante on, its ante mode: st.feature.cost), cut to the currency decimals like every bet; in a count game (secim.tur 'adet') the
         field is labelled TOTAL. +/- still move the base bet. Without st.secim this is the 0.2.6 bar. */
      const secMb = secimKur(), ftOn = !!(st.feature && st.feature.cost > 0), skOn = !ftOn && !!secMb && st.secim.cost > 0;
      const betShown = ftOn ? st.feature.cost : skOn ? st.secim.cost : st.bet;
      const bv = q('bar-bet-value'), bt = kes(betShown); bv._kisa = kisa(bt); num(bv, bt, 'bar'); q('bar-bet').classList.toggle('is-mode', ftOn && betShown !== st.bet);
      const toplamEt = !!secMb && st.secim.tur === 'adet', bl = q('bar-bet-label'), blt = T(toplamEt ? 'bar.totalBet' : 'bar.bet');
      if (bl.innerHTML !== blt) bl.innerHTML = blt;
      q('bar-bet').classList.toggle('is-total', toplamEt);
      eylemKur(); canliKur();
      num(q('bar-fs-value'), st.bonus ? String(st.bonus.left) : '', 'bar');
      const busy = st.spinning || st.auto > 0, spin = q('bar-spin');
      setIcon(spin, busy ? 'stop' : 'spin'); spin.dataset.act = busy ? 'stop' : 'spin'; spin.setAttribute('aria-label', T(busy ? 'aria.stop' : 'aria.spin')); spin.disabled = !!st.locked && !busy;
      q('bar-spin-count').textContent = st.auto > 0 ? (st.auto === Infinity ? T('auto.inf') : String(st.auto)) : '';
      setIcon(q('bar-turbo'), 'turbo' + st.turbo); q('bar-turbo').setAttribute('aria-label', T('aria.turbo') + ': ' + T('speed.' + st.turbo)); q('bar-turbo').classList.toggle('is-on', st.turbo > 0);
      setIcon(q('bar-sound'), st.muted ? 'mute' : 'sound'); q('bar-auto').classList.toggle('is-on', st.auto > 0);
      const idle = !busy && !st.locked && !st.bonus;
      q('bar-bet-plus').disabled = !idle || !st.canBetUp; q('bar-bet-minus').disabled = !idle || !st.canBetDown; q('bar-bet').disabled = !idle;
      q('bar-auto').disabled = !!st.locked && !(st.auto > 0);
      if (secMb) {        // 0.3.0: the choice works while the bar is idle; a sticky mode that is not the ante (a kept-on special round) puts it out of use
        const i = st.secim.i | 0, ok = idle && !(st.feature && !st.feature.ante), cur = st.secim.list[i] || st.secim.list[0];
        secMb.classList.toggle('is-off', !!(st.feature && !st.feature.ante));
        qa('bar-secim-opt').forEach((b, k) => { const on = k === i; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.disabled = !ok; });
        const nx = q('bar-secim-next'), ad = (st.secim.etiket ? st.secim.etiket + ' ' : '') + cur.etiket;
        nx.disabled = !ok; nx.dataset.i = i; nx.setAttribute('aria-label', T('aria.secimNext', { x: ad }));
        const nv = q('bar-secim-next-value'); if (nv.textContent !== cur.etiket) nv.textContent = cur.etiket;
      }
      const buy = q('bar-buy'), lab = q('bar-buy-label'), ft = st.feature;
      const text = ft ? String(ft.name).toUpperCase().split(' ').join('<br>') : T('bar.buy');
      if (lab._h !== text) { lab._h = text; lab.innerHTML = text; }
      buy.dataset.act = ft ? 'featureOff' : 'buy'; buy.classList.toggle('is-on', !!ft); buy.disabled = ft ? !!st.locked : !idle;      // a feature that is on can be switched off any time (one tap), also mid-spin and in autoplay
      buy.setAttribute('aria-label', ft ? T('aria.featOff', { name: ft.name, cost: kes(ft.cost || 0) }) : T('aria.buy'));
      const j = st.jur, jb = q('jur'); jb.hidden = !j;
      if (j) { q('jur-rtp').textContent = j.rtp ? T('bar.rtp', { v: j.rtp }) : ''; q('jur-session').textContent = j.session ? T('bar.session', { v: j.session }) : ''; q('jur-net').textContent = j.net !== undefined && j.net !== null ? T('bar.net', { v: kes(j.net) }) : ''; }
    }
    /* 0.3.0 (Burst). st.secim = { tur: 'adet'|'risk', etiket, list: [{ etiket, mod }], i, cost } (or null): the player's choice, built at the end
       of the bet plate only when a game gives it (two or more options); one button per option (act=secim, data-i) on the wide bars, the game's
       label over them ("KNIVES", "RISK"), and one "next choice" button (act=secimNext) on the portrait and mini bars. st.eylem = the word on
       the play button (text, { en, tr, social } or true = the kit's PLAY). st.best = the session's best win and
       st.canli = the live total multiplier of the round: both in a small strip at the top centre (canli). Without them the bar is exactly the 0.2.6 bar.      */
    function secimKur() {
      const c = st.secim, cur = q('bar-secim');
      const sig = c && Array.isArray(c.list) && c.list.length > 1 ? [c.tur, c.etiket, c.list.map(x => x.etiket + ':' + x.mod).join(','), T.lang, T.social].join('|') : '';
      if (cur && cur._sig === sig) return cur;
      if (cur) cur.remove();
      cls('has-secim', !!sig); cls('is-secim-adet', !!sig && c.tur === 'adet'); cls('is-secim-risk', !!sig && c.tur !== 'adet');
      if (!sig) return null;
      rootEl.style.setProperty('--ui-secim-n', c.list.length);
      const box = el('div', 'bar-secim', { role: 'radiogroup', aria: c.etiket || T('aria.secimGroup') }, [
        c.etiket ? el('span', 'bar-secim-label', { cls: 'ui-label', text: c.etiket, 'aria-hidden': 'true' }) : null,
        el('div', 'bar-secim-opts', null, c.list.map((x, i) => el('button', 'bar-secim-opt', { act: 'secim', role: 'radio', data: { i, mod: x.mod }, aria: (c.etiket ? c.etiket + ' ' : '') + x.etiket },
          el('span', 'bar-secim-opt-label', { fit: true, text: x.etiket })))),
        el('button', 'bar-secim-next', { act: 'secimNext' }, [el('b', 'bar-secim-next-value', { fit: true }), c.etiket ? el('span', 'bar-secim-next-label', { cls: 'ui-label', fit: true, text: c.etiket, 'aria-hidden': 'true' }) : null])]);
      box._sig = sig; q('bar-plate-b').append(box);
      return box;
    }
    // the top status strip (0.3.0): the live TOTAL x of the round (st.canli) and the session's best win (st.best); each part only when given
    function canliKur() {
      const x = typeof st.canli === 'number', b = typeof st.best === 'number', cur = q('canli');
      cls('has-canli', x); cls('has-best', b);
      if (!x && !b) { if (cur) cur.remove(); return; }
      const sig = (x ? 'x' : '') + (b ? 'b' : '') + T.lang + T.social;
      let e = cur;
      if (!e || e._sig !== sig) {
        if (e) e.remove();
        e = rootEl.insertBefore(el('div', 'canli', { role: 'status' }, [
          x ? el('div', 'canli-x', null, [el('span', 'canli-x-label', { cls: 'ui-label', text: T('bar.canli') }), el('b', 'canli-x-value')]) : null,
          b ? el('div', 'canli-best', null, [el('span', 'canli-best-label', { cls: 'ui-label', text: T('bar.best') }), el('b', 'canli-best-value')]) : null]), q('bar'));
        e._sig = sig;
      }
      if (x) { const tx = T('win.x', { x: Number(st.canli).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }), v = q('canli-x-value'); if (v.textContent !== tx) v.textContent = tx; }
      if (b) { const tb = st.best > 0 ? fmt(st.best, { win: true }) : '–', v = q('canli-best-value'); if (v.textContent !== tb) v.textContent = tb; }
      return e;
    }
    function eylemKur() {
      const e = st.eylem, w = q('bar-spin-word');
      const word = e === true ? T('bar.play') : typeof e === 'string' ? e : e && typeof e === 'object' ? String((T.social && e.social) || e[T.lang] || e.en || T('bar.play')) : '';
      cls('has-eylem', !!word);
      if (!word) { if (w) w.remove(); return; }
      const x = w || q('bar-spin').appendChild(el('span', 'bar-spin-word', { fit: true, 'aria-hidden': 'true' }));
      if (x.textContent !== word) x.textContent = word;
    }
    ui.set = function (patch) { Object.assign(st, patch); renderBar(); fitTexts(q('bar')); return ui; };

    // ---- layout and fitting ----
    function pickLayout(W, H) {
      if (W / H < 1.2) return { name: 'port', u: Math.min(W, H / 1.3, 520) / 100 };
      const u = Math.min(H, W / 1.6) / 100;
      if (H < 330 || W < 700) return { name: 'mini', u };
      return { name: 'land', u, short: u < 5.64 };
    }
    A.duzenSec = pickLayout;
    /* fitText: a text wider than its box first gets the class "is-tight" (a skin may narrow its letters there: AW uses the
       variable font's narrow width, so 1,000,000,000.375 GC keeps a readable size), then the font steps down (never under 9 px) */
    /* kisa(text): the same amount, exact, in K / M units ("3,000,000.00 GC" -> "3M GC", "$300,000.00" -> "$300K", "1,234,500.00 GC" ->
       "1.2345M GC"); every digit kept, nothing rounded. Only when shorter. Used by BET (0.2.5) when the per-spin amount of a mode
       does not fit at the smallest size even in a narrow box (GC 10,000 x 300 at 305x560 / 400x225); the full amount stays in aria-label. */
    function kisa(t) {
      const m = /\d[\d,]*(\.\d+)?/.exec(t); if (!m) return t;
      const parts = m[0].replace(/,/g, '').split('.'), int = parts[0], frac = parts[1] || '';
      for (const [n, k] of [[6, 'M'], [3, 'K']]) if (int.length > n) {
        const a = int.slice(0, -n), b = (int.slice(-n) + frac).replace(/0+$/, '');
        const r = t.slice(0, m.index) + a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : '') + k + t.slice(m.index + m[0].length);
        return r.length < t.length ? r : t;
      }
      return t;
    }
    function fitText(e) {
      if (e._kisaOn) { e._kisaOn = false; const full = e._t; e._t = undefined; num(e, full, 'bar'); }      // back to the full amount, then measure again
      e.style.fontSize = ''; e.classList.remove('is-tight');
      if (!e.offsetParent && e.offsetWidth === 0) return;
      shrink(e);
      if (e._kisa && e._kisa !== e._t && e.scrollWidth > e.clientWidth + 1) {
        const full = e._t; num(e, e._kisa, 'bar'); e._t = full; e.setAttribute('aria-label', full); e._kisaOn = true;
        e.style.fontSize = ''; e.classList.remove('is-tight'); shrink(e);
      }
    }
    function shrink(e) {
      if (e.getAttribute('data-ui-fit') === 'box') {
        let fs = parseFloat(getComputedStyle(e).fontSize), n = 0;
        while ((e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) && fs > MINFS && n++ < 40) { fs = Math.max(MINFS, fs - .5); e.style.fontSize = fs + 'px'; }
        return;
      }
      const cw = e.clientWidth; let sw = e.scrollWidth;
      if (cw > 0 && sw > cw && !e.classList.contains('is-painted')) { e.classList.add('is-tight'); sw = e.scrollWidth; }
      if (cw > 0 && sw > cw) { const fs = parseFloat(getComputedStyle(e).fontSize); e.style.fontSize = Math.max(MINFS, Math.floor(fs * cw / sw * 20) / 20) + 'px'; }
      // a painted number that still does not fit at the smallest size goes back to live text (never cut, never under 9 px)
      if (e.classList.contains('is-painted') && e.scrollWidth > e.clientWidth + 1) { e.textContent = e._kisaOn ? e._kisa : e._t; if (!e._kisaOn) e.removeAttribute('aria-label'); e.classList.remove('is-painted'); e.style.fontSize = ''; shrink(e); }
    }
    const fitTexts = scope => { if (scope) scope.querySelectorAll('[data-ui-fit]').forEach(fitText); };
    /* a panel that does not fit steps down its density (data-fit 0 -> 2: art and secondary lines go, gaps tighten); text never goes below 9 px.
       0.3.7 (Stake review, BG32, 3 Dec: a pop-out window cut the second row of BUY buttons): two more steps, so nothing is ever cut.
       3: the feature menu drops the lines the confirmation and the rules repeat (description, volatility), gaps tighten again;
       4 (last resort): the panel's body ([data-ui-govde]: the feature list, the settings rows, the grids; else the panel itself)
       scrolls ([data-ui-scroll="y"], touch pan-y) while the head and the buttons stay in place. */
    function fitPanel(p) {
      if (p._kaydir) { p._kaydir.removeAttribute('data-ui-scroll'); p._kaydir.scrollTop = 0; p._kaydir = null; }
      for (let d = 0; d <= 4; d++) {
        if (d === 4) { const g = p.querySelector(':scope > [data-ui-govde]') || p; if (!g.hasAttribute('data-ui-scroll')) { g.setAttribute('data-ui-scroll', 'y'); p._kaydir = g; } }
        p.dataset.fit = d; fitTexts(p); if (p.scrollHeight <= p.clientHeight + 1 && p.scrollWidth <= p.clientWidth + 1) break;
      }
    }
    function fitScreen(name) { const s = S[name]; if (!s || s.el.hidden) return; const p = s.el.querySelector('.ui-panel, .ui-card'); if (p) fitPanel(p); else fitTexts(s.el); }
    function relayout() {
      const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
      const L = pickLayout(W, H);
      for (const n of ['land', 'port', 'mini']) cls('ui--' + n, L.name === n);
      cls('ui--short', L.short);
      rootEl.style.setProperty('--u', L.u.toFixed(4) + 'px');
      const changed = ui.layout !== L.name; ui.layout = L.name; ui.u = L.u; ui.short = !!L.short;
      if (changed) for (const n of Object.keys(ui.open_)) S[n].render(ui.open_[n]);      // column counts depend on the layout
      fitTexts(q('bar'));
      const bar = q('bar').getBoundingClientRect(), top = rootEl.getBoundingClientRect();
      rootEl.style.setProperty('--ui-zone-b', Math.max(0, Math.round(top.bottom - bar.top)) + 'px');
      for (const n of Object.keys(ui.open_)) fitScreen(n);
      const fx = q('fx'); if (fx.width !== W || fx.height !== H) { fx.width = W; fx.height = H; }
    }
    ui.relayout = relayout; ui.fit = relayout;
    // where the stage may draw: the bar's box and the free area above it (CSS px, relative to the host)
    ui.bolge = function () {
      const r = rootEl.getBoundingClientRect(), b = q('bar').getBoundingClientRect();
      return { layout: ui.layout, short: ui.short, u: ui.u, bar: { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height }, free: { x: 0, y: 0, w: r.width, h: b.top - r.top } };
    };

    // ---- screens ----
    ui.open = function (name, data) {
      const s = S[name]; if (!s) throw new Error('Arayuz: unknown screen "' + name + '"');
      ui.open_[name] = data || {}; s.render(ui.open_[name]); s.el.hidden = false; s.el.classList.add('is-open');
      rootEl.classList.add('has-' + name); if (s.moment) fxYer(); fitScreen(name);
      if (s.modal) { const p = s.el.querySelector('.ui-panel'); if (p && !o.hareketsiz) try { p.focus({ preventScroll: true }); } catch (e) {} }
      return ui;
    };
    // opt.fit === false: redraw without fitting again (the shell's fast steps: the Mystery light, a running count)
    ui.update = function (name, patch, opt) { if (!ui.open_[name]) return ui; Object.assign(ui.open_[name], patch); S[name].render(ui.open_[name]); if (!(opt && opt.fit === false)) fitScreen(name); return ui; };
    ui.close = function (name) { const s = S[name]; if (!s || !ui.open_[name]) return ui; delete ui.open_[name]; s.el.hidden = true; s.el.classList.remove('is-open'); rootEl.classList.remove('has-' + name); fxYer(); return ui; };
    /* 0.2.5: the particle canvas lives inside the open moment, over its dim and under its card (the burst is the card's own
       celebration: never in front of the card, never under the dim); with no moment open it goes back to its root slot */
    function fxYer() {
      const fx = q('fx'); if (!fx) return;
      const n = Object.keys(ui.open_).reverse().find(k => S[k].moment), box = n ? S[n].el : rootEl;
      if (n) { if (fx.parentNode === box) return; const d = box.firstElementChild && box.firstElementChild.hasAttribute('data-ui-deco') ? box.firstElementChild.nextSibling : box.firstChild; box.insertBefore(fx, d); }
      else if (fx.parentNode !== rootEl) rootEl.insertBefore(fx, q('bar'));
    }
    ui.closeAll = function () { Object.keys(ui.open_).forEach(ui.close); return ui; };
    ui.isOpen = name => (name ? !!ui.open_[name] : Object.keys(ui.open_).some(n => S[n].modal));
    let toastT = 0;
    ui.toast = function (text, opt) {
      const t = q('toast-text'); clearTimeout(toastT);
      if (!text) { t.hidden = true; return ui; }
      t.textContent = text; t.dataset.kind = (opt && opt.kind) || 'info'; t.hidden = false;
      if (!(opt && opt.sticky)) toastT = setTimeout(() => { t.hidden = true; }, (opt && opt.ms) || 2400);
      return ui;
    };
    ui.introHost = () => q('intro-brand');     // the skin's brand opening plays inside this element (skin.acilis)
    ui.fxCanvas = () => q('fx');

    // ---- actions: every control carries data-act; the shell receives onAction(name, detail) ----
    const emit = (name, detail) => { if (typeof o.onAction === 'function') o.onAction(name, detail || {}); };
    rootEl.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b || !rootEl.contains(b)) {
        // a tap on the dimmed area closes a dismissible sheet
        const sh = e.target.closest('.ui-sheet'); if (sh && e.target === sh) { const n = sh.dataset.ui; if (S[n] && S[n].dismiss) { ui.close(n); emit('close', { of: n }); } }
        return;
      }
      if (b.disabled || b.getAttribute('aria-disabled') === 'true') return;
      const act = b.dataset.act, d = Object.assign({}, b.dataset); delete d.act; delete d.ui;
      if (act === 'close') ui.close(d.of);
      if (act === 'rulesTab') { const sec = rootEl.querySelector('[data-ui="rules-section"][data-sec="' + d.sec + '"]'), body = q('rules-body'); if (sec) body.scrollTop = sec.offsetTop - body.offsetTop; markTab(d.sec); return; }
      e.stopPropagation();
      emit(act, d);
    });
    rootEl.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.key; if (k) emit('set', { key: k, value: e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : +e.target.value }); });
    rootEl.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const n = Object.keys(ui.open_).reverse().find(k => S[k].dismiss); if (n) { ui.close(n); emit('close', { of: n }); e.stopPropagation(); }
    });

    // ---- options that rebuild the DOM (language, social, currency) ----
    ui.ayar = function (patch) {
      Object.assign(o, patch);
      T = A.metin.create({ lang: o.dil, social: o.social, burst: !!o.burst });
      const open = Object.assign({}, ui.open_);
      build(); renderBar(); applyColors();
      for (const n of Object.keys(open)) { S[n].render(open[n]); S[n].el.hidden = false; S[n].el.classList.add('is-open'); }
      fxYer(); relayout(); return ui;
    };
    function applyColors() {
      if (o.accent) rootEl.style.setProperty('--ui-accent', o.accent);
      if (o.accentInk) rootEl.style.setProperty('--ui-accent-ink', o.accentInk);
      cls('ui--still', o.hareketsiz);
    }
    ui.metin = () => T;
    ui.secenek = o;
    ui.destroy = function () { ro && ro.disconnect(); root.removeEventListener('resize', relayout); rootEl.remove(); };

    build(); applyColors(); host.append(rootEl); renderBar();
    let ro = null;
    if (root.ResizeObserver) { ro = new ResizeObserver(relayout); ro.observe(host); }
    root.addEventListener('resize', relayout);
    relayout();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(relayout);
    return ui;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
