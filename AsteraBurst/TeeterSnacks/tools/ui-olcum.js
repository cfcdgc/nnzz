#!/usr/bin/env node
/* UI measurement of Teeter Snacks IN THE REAL GAME (adapted from FoldwingAirmail/tools/ui-olcum.js, 4 Dec 2026) (mock RGS), at the 13 sizes of the Burst pill measurement
   (kits/burst-ornek/hap/olcum.js): the ui-core checks (overflow, outside the window, cut, overlap, text under 9 px, touch size,
   required elements, currency, social words, contract violations, page errors), read from kits/ui-core/tools/ui-olcum.js itself
   (one truth, nothing copied by hand), the pill's own rules (controls inside the pill, the verb the largest control, amounts in
   the band above it), and the stage: the machine, the girl, the flyer, the chalkboard and the shelf cards inside the free area, nothing on the pill.
   The kit tools are only read: their own runners write temp folders inside kits/, which this game's agents may not touch.
     node tools/ui-olcum.js [--boyut 1280x720,390x844] [--durum bar,spin] [--port P+3]
   Output: qa/ui-olcum/burst-ab/rapor.json, ozet.txt, olcum.json (read by tools/package-release.py). Exit 1 when anything failed. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { GAME, QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 3), OUT = path.join(QA, 'ui-olcum', AYAR.marka);
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const SRC = fs.readFileSync(path.join(KITS, 'ui-core', 'tools', 'ui-olcum.js'), 'utf8');
const OLC = new Function('return `' + SRC.match(/const OLC = `([\s\S]*?)`;\r?\n/)[1] + '`')();
const GEREKLI = new Function('return ' + SRC.match(/const GEREKLI = (\{[\s\S]*?\r?\n\});/)[1])();
const HSRC = fs.readFileSync(path.join(KITS, 'burst-ornek', 'hap', 'olcum.js'), 'utf8');
const HAP = new Function('return `' + HSRC.match(/const HAP = `([\s\S]*?)`;\r?\n/)[1] + '`')();
const TUTAR = ['bar-balance-value', 'bar-bet-value', 'bar-win-value', 'bar-total-value', 'canli-best-value', 'buy-item-price', 'buy-bet-value', 'confirm-price', 'confirm-after', 'bigwin-amount', 'bonustotal-amount', 'bet-level'];
const SIZES = A.boyut ? String(A.boyut).split(',') : ['305x560', '320x568', '360x640', '375x667', '390x844', '400x225', '480x270', '640x360', '800x450', '844x390', '1024x576', '1280x720', '1920x1080'];
const DURUMLAR = A.durum ? String(A.durum).split(',') : ['bar', 'spin', 'kurallar', 'ayar', 'otomatik', 'bahis', 'onay', 'social'];
const E = require(path.join(__dirname, '..', 'engine.js'));
const ID = { uzun: kimlikBul('soda5', b => b.payoutMultiplier > 0) };
// required elements of the pill (as kits/burst-ornek/hap/olcum.js): no BUY, no free-spin counter; LETTERS segments or the next key
const gerekli = (d0, size) => {
  // WIN stays empty (hidden) until the first win of the session; here no round has been played yet (the kit demo shows it filled).
  // confirm-note is the kit's "stays on" line, shown only for sticky modes (Shake The Machine is a one-shot special round).
  const strip = n => !/^bar-(buy|fs)/.test(n) && !(['spin', 'bar', 'social'].includes(d0) && /^bar-win/.test(n)) && n !== 'confirm-note';
  const d = d0 === 'spin' || d0 === 'social' ? 'bar' : d0;
  let g = (GEREKLI[d] || []).filter(strip);
  const [W, H] = size.split('x').map(Number), port = W / H < 1.2, mini = !port && (H < 330 || W < 700);
  if (mini) g = g.filter(n => n !== 'bar-bet-label');
  if (d === 'kurallar') g = g.filter(n => !/^rules-tab/.test(n)).concat(['rules-tab']);
  if (d !== 'bar') return g;
  const seg = port ? W >= 360 : !mini;
  return g.concat(['bar-secim', 'canli-best-value'], d0 !== 'spin' ? ['bar-spin-word'] : [], seg ? ['bar-secim-opt*3', 'bar-secim-opt-label*3'] : ['bar-secim-next', 'bar-secim-next-value']);
};
const SAHNE = `(() => { const k = Sahne.test.durum().oyun.kutu, f = window.__oyun.bolge && window.__oyun.bolge.free, err = [];
  if (!k || !f) return ['stage boxes missing'];
  const K = { makine: k, kiz: k.kiz, ilan: k.ilan, tahta: k.tahta, kartlar: k.kartlar }; for (const n of Object.keys(K)) { const b = K[n]; if (!b) { err.push('no box ' + n); continue; }
    if (b.x < f.x - 8 || b.y < f.y - 8 || b.x + b.w > f.x + f.w + 8 || b.y + b.h > f.y + f.h + 8) err.push('stage ' + n + ' outside the free area [' + [b.x, b.y, b.w, b.h].map(Math.round) + '] free [' + [f.x, f.y, f.w, f.h].map(Math.round) + ']'); }
  const bar = document.querySelector('[data-ui="bar"]').getBoundingClientRect(), pill = document.querySelector('.hap-zemin');
  if (pill) { const p = pill.getBoundingClientRect(); for (const n of ['makine', 'kiz', 'ilan', 'tahta', 'kartlar']) { const b = K[n]; if (b && b.y + b.h > p.top - 2 && b.x < p.right && b.x + b.w > p.left) err.push('stage ' + n + ' touches the pill'); } }
  void bar; return err; })()`;

(async () => {
  tmpOn(); fs.mkdirSync(OUT, { recursive: true });
  const report = { marka: AYAR.marka, tarih: new Date().toISOString(), boyutlar: SIZES, sonuc: {}, hap: {}, kontrol: 0, hatali: 0 };
  let p = null, m = null, code = 0;
  try {
    m = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    const ac = async (q) => {
      p.errors.length = 0;
      await p.goto(m.url(Object.assign({ hizli: 1, giris: 0, mute: 1, hareket: 0 }, q)));
      if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
      const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
      await sleep(400);
    };
    for (const size of SIZES) {
      const [W, H] = size.split('x').map(Number), res = report.sonuc[size] = {};
      const setSize = async () => { for (let i = 0; i < 6; i++) { await p.size(W, H, false); if (await p.until(`innerWidth === ${W} && innerHeight === ${H}`, 1500)) return; await p.size(W + 1, H + 1, false); await sleep(150); } throw new Error('size ' + size + ' not applied'); };
      await setSize(); m.sifirla(true); await ac({}); await setSize(); await sleep(300);
      for (const d of DURUMLAR) {
        let r;
        try {
          if (d === 'social') { m.sifirla(true); m.ayar({ currency: 'XGC' }); await ac({ social: 'true', currency: 'XGC' }); await setSize(); await sleep(300); }
          if (d === 'spin') { m.ayar({ force: { soda5: ID.uzun } }); await p.eval(`Kabuk.son.secim(2)`); await sleep(200); await p.eval(`(() => { const b = document.querySelector('[data-ui="confirm-ok"]'); if (Kabuk.son.ui.isOpen('confirm') && b) b.click(); })()`); await sleep(200); await p.eval(`Sahne.saat.setSpeed(0.2); Kabuk.son.spin(); true`); await sleep(700); }
          if (d === 'kurallar') await p.eval(`Kabuk.son.eylem('rules')`);
          if (d === 'ayar') await p.eval(`Kabuk.son.eylem('menu')`);
          if (d === 'otomatik') await p.eval(`Kabuk.son.eylem('auto')`);
          if (d === 'bahis') await p.eval(`Kabuk.son.eylem('betPick')`);
          if (d === 'onay') await p.eval(`Kabuk.son.ozellik('shake')`);
          await sleep(350);
          await p.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
          const durum = d === 'spin' || d === 'social' ? 'bar' : d;
          r = await p.eval(`${OLC}(${JSON.stringify(durum)}, ${JSON.stringify(gerekli(d, size))}, ${JSON.stringify(TUTAR)}, ${JSON.stringify(d === 'social' ? 'buyuk' : 'usd')}, ${d === 'social' ? 'true' : 'false'})`);
          if (['bar', 'spin', 'social'].includes(d)) { const h = await p.eval(HAP); r.err.push(...h.err); r.hap = h.info; r.err.push(...await p.eval(SAHNE)); }
        } catch (e) { r = { err: ['check failed: ' + String(e.message || e).split('\n')[0]], info: {} }; }
        // BEST shows the kit's dash until the first win: not an amount
        r.err = r.err.filter(e => !/amount without currency: canli-best-value "[–-]"/.test(e));
        // the kit's decorative light behind the confirm emblem (buy-item-glow, data-ui-over, 150 % of the art box) is clipped by the
        // kit's own confirm panel in landscape; core layout, not the game's (orkestra/istekler-kit.md, AB39 4 Dec). Reported in ozet.txt.
        const glow = r.err.filter(e => e === 'cut by confirm-panel: buy-item-glow'); if (glow.length) { report.kitNotu = (report.kitNotu || 0) + 1; r.err = r.err.filter(e => !glow.includes(e)); }
        for (const e of p.errors.splice(0)) r.err.push('page error: ' + String(e).split('\n')[0]);
        res[d] = r; report.kontrol++; if (r.err.length) report.hatali++;
        if (d === 'bar' && r.hap) report.hap[size] = Object.assign({ layout: r.info.layout }, r.hap);
        // back to idle
        try {
          if (d === 'spin') { await p.eval(`Sahne.saat.setSpeed(1); Kabuk.son.dur(); true`); for (let i = 0; i < 60 && await p.eval('Kabuk.son.durum().busy'); i++) await sleep(200); }
          await p.eval(`Kabuk.son.ui.closeAll && Kabuk.son.ui.closeAll(); true`); await sleep(150);
        } catch (e) { /* the next state reloads if needed */ }
      }
      console.log(`${size.padEnd(10)} ${Object.keys(res).length} checks, ${Object.values(res).filter(r => r.err.length).length} failed`);
    }
  } catch (e) { console.error('ui-olcum stopped: ' + (e.stack || e)); code = 2; }
  finally { if (p) await p.close().catch(() => {}); if (m) await m.kapat(); tmpOff(); }
  if (code) process.exit(code);
  const lines = [], by = new Map();
  for (const [size, res] of Object.entries(report.sonuc)) for (const [k, r] of Object.entries(res)) for (const e of r.err) { const id = k + ' :: ' + e.replace(/\[[-\d, ]+\]|\d+(\.\d+)?x\d+(\.\d+)?|\d+>\d+|\(\d+x\d+\)/g, '').trim(); if (!by.has(id)) by.set(id, []); by.get(id).push(size); }
  lines.push(`ui-olcum (real game)  ${AYAR.marka}  ${report.tarih}`, `${report.kontrol} checks at ${SIZES.length} sizes: ${report.hatali} failed, ${by.size} distinct problems`, '');
  if (report.kitNotu) lines.push(`kit note: the confirm card's emblem light (buy-item-glow) is clipped by the kit's confirm panel at ${report.kitNotu} size(s); left out of the count (orkestra/istekler-kit.md)`, '');
  for (const [id, at] of by) lines.push(id + '   @ ' + at.join(' '));
  lines.push('', 'pill per size (bar state): layout | pill W x H (% W / % H) | bottom gap | breathing band | verb | smallest control | fonts verb/bet/top/label');
  for (const [size, h] of Object.entries(report.hap)) lines.push(`${size.padEnd(10)} ${String(h.layout).padEnd(11)} ${h.pillW}x${h.pillH} (${h.pillWpct}% / ${h.pillHpct}%) | ${h.bottom} | ${h.nefes} | ${h.verb} | ${h.minHit} ${h.minHitAt} | ${h.verbFont}/${h.betFont}/${h.topFont}/${h.labelFont} px`);
  fs.writeFileSync(path.join(OUT, 'rapor.json'), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(OUT, 'ozet.txt'), lines.join('\n') + '\n');
  const tam = !A.boyut && !A.durum;
  yaz(path.join(OUT, 'olcum.json'), { marka: AYAR.marka, tarih: report.tarih, tam, boyutlar: SIZES, gecti: report.hatali === 0, kontrol: report.kontrol, hatali: report.hatali, surumSha: sha(path.join(GAME, 'ui', 'SURUM.json')), kod: report.hatali ? 1 : 0 });
  console.log('\n' + lines.join('\n') + '\n' + path.join(OUT, 'ozet.txt'));
  process.exit(report.hatali ? 1 : 0);
})();
