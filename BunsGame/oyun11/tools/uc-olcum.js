#!/usr/bin/env node
/* Extreme points of the water, the chains, the lamps and the scene King against the bar edge and the screen edges, measured in code on
   EVERY frame (50 ms, manual clock) of: idle with the water surge and the King's swings, and each bonus intro scene from its first frame
   to its held frame and through the lid out (orkestra/k2-2aralik/DENETIM-DONGUSU.md §1).
     node tools/uc-olcum.js [--w 1920 --h 990]      -> qa/kanit/uc-olcum-<w>x<h>.json, one line per check (PASS/FAIL) */
'use strict';
const fs = require('fs'), path = require('path');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), W = +(A.w || 1920), H = +(A.h || 990);
const myId = kind => kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === kind) && b.payoutMultiplier < 80000, 4000);
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
// one frame, in CSS px: bar top, water box, chain top, ring <-> claw distance, lamp boxes; the scene's chain, ring, King
const OLC = `(() => { const r = Sahne.app.canvas.getBoundingClientRect(), k = r.width / Sahne.app.screen.width, SO = SahneOyun;
  const B = o => { if (!o || o.destroyed) return null; let al = 1; for (let x = o; x; x = x.parent) { if (!x.visible) return null; al *= x.alpha; } if (al < 0.02) return null; const b = o.getBounds(); return { x0: b.x * k + r.left, y0: b.y * k + r.top, x1: (b.x + b.width) * k + r.left, y1: (b.y + b.height) * k + r.top }; };
  const G = (o, p) => { const q = o.toGlobal(p || { x: 0, y: 0 }); return { x: q.x * k + r.left, y: q.y * k + r.top }; };
  const mesafe = (a, b) => a && b ? Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 10) / 10 : null;
  const bar = document.querySelector('[data-ui="bar"]').getBoundingClientRect(), A = SO.kralAsma, m = SO.maskot, o = { barUst: bar.top };
  const arka = SO.parcaKutulari(); o.su = arka.su ? { y1: arka.su.y + arka.su.h, x0: arka.su.x } : null; o.paraAlt = ['para0', 'para1'].map(n => arka[n] ? arka[n].y + arka[n].h : null); o.yolUst = arka.yol ? arka.yol.y : null;
  if (A && A.visible) { o.zincirUst = B(A.zincir) && B(A.zincir).y0; const u = m.nokta('clawTip', 0, 0); o.halkaPence = mesafe(G(A.halka), u && G(m.view, u)); }
  const kk = SO.kralKutu, D = SO.dugum, K = SO.komp; o.ayak = kk && G(m.view, { x: kk.x + kk.w / 2, y: kk.y + kk.h }); o.hazine = K && K.hazine ? B(K.hazine) : null; const h2 = K && K.hazine2 ? B(K.hazine2) : null; if (o.hazine && h2) o.hazine = { x0: Math.min(o.hazine.x0, h2.x0), x1: Math.max(o.hazine.x1, h2.x1), y0: Math.min(o.hazine.y0, h2.y0), y1: Math.max(o.hazine.y1, h2.y1) };
  if (D) { o.kunye = B(D.kunye); o.govde = B(D.govde); o.fareler = D.ratlar.map(B).filter(Boolean); o.fareAyak = D.ratlar.filter(r => B(r)).map(r => G(r).y); }
  o.lamba = ['lamba0', 'lamba1'].map(n => arka[n] ? { x0: arka[n].x, x1: arka[n].x + arka[n].w, y0: arka[n].y } : null);
  const g = SO.sahneGiris; if (g) { o.t = g.t; o.sZincirUst = B(g.zincir) && B(g.zincir).y0; const u = g.P.nokta('clawTip', 0, 0); o.sHalkaPence = mesafe(G(g.halka), u && G(g.P.view, u)); const kb = B(g.P.view); o.sKral = kb; o.fareAlt = g.fareler ? Math.max(0, ...g.fareler.map(f => { const b = B(f); return b ? b.y1 : 0; })) : 0; o.sYazi = B(g.say); o.sTson = g.D.T; const ag = g.P.nokta('mouth', 0, 0); o.sAgiz = ag && G(g.P.view, ag); }
  o.W = innerWidth; o.H = innerHeight; return JSON.stringify(o); })()`;
(async () => {
  tmpOn(); let p = null, mock = null; const kare = [], sonuc = [];
  const ok = (ad, kosul, det) => { sonuc.push({ ad, ok: !!kosul, det }); console.log((kosul ? 'PASS ' : 'FAIL ') + ad + '  ' + JSON.stringify(det)); };
  try {
    mock = await mockBaslat({ port: AYAR.port + 7 });
    p = await cdp().open({ width: W, height: H });
    const ac = async () => { await p.goto(mock.url({ clock: 'manual', giris: 0, mute: 1 })); if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready'); await adim(p, 500); };
    // 1. idle 9 s (the water surge comes at 2.5 s), with the King's big swings
    await ac(); const idle = [];
    for (let i = 0; i < 180; i++) {
      if (i === 40) await p.eval(`void SahneOyun.maskot.tepki('react_big')`); if (i === 100) await p.eval(`void SahneOyun.maskot.tepki('grab')`); if (i === 140) await p.eval(`void SahneOyun.maskot.tepki('bonus')`);
      if (i === 60) await p.eval(`SahneOyun.dugum.ratlar.forEach(r => { r.visible = true; })`);
      await adim(p, 50); idle.push(JSON.parse(await p.eval(OLC)));
    }
    const enAlt = Math.max(...idle.filter(f => f.su).map(f => f.su.y1)), barUst = idle[0].barUst;
    ok('water: its lowest point stays above the bar edge on every idle frame (lands on the floor)', !idle.some(f => f.su) || enAlt <= barUst + 1, { enAlt, barUst, kare: idle.length });
    const pa = idle.flatMap(f => f.paraAlt.filter(x => x != null)), yu = idle.map(f => f.yolUst).filter(x => x != null);
    ok('coin heaps: their bottom stays above the bar edge; the walkway lip shows above it (floor line)', Math.max(...pa) <= barUst + 1 && Math.max(...yu) < barUst, { paraEnAlt: Math.max(...pa), yolEnAlcakUst: Math.max(...yu), barUst });
    const zu = idle.filter(f => f.zincirUst != null).map(f => f.zincirUst);
    ok('chain: its top is above the screen top on every frame (no loose end on screen)', zu.length === idle.length && Math.max(...zu) < 0, { enAlcakUst: Math.max(...zu), kare: zu.length });
    const hp = idle.map(f => f.halkaPence).filter(x => x != null);
    ok('ring: in the claw on every frame (ring grip <-> claw tip <= 6 px)', hp.length === idle.length && Math.max(...hp) <= 6, { enCok: Math.max(...hp) });
    const lm = idle.flatMap(f => f.lamba.filter(Boolean));
    ok('lamps: inside the screen sideways and hung from above the top edge on every frame', lm.every(l => l.x0 >= 0 && l.x1 <= idle[0].W && l.y0 <= 1), { enSol: Math.min(...lm.map(l => l.x0)), enSag: Math.max(...lm.map(l => l.x1)), W: idle[0].W, enUst: Math.max(...lm.map(l => l.y0)), adet: lm.length / idle.length });
    // audit K2: the King stands on the hoard; K1/K4: the tag, the knot and the seated gang are on screen, above the bar, feet on the floor
    const hz = idle.filter(f => f.hazine);
    ok('King: in landscape his feet are on the hoard top on every frame (feet inside the hoard box, at most 30 px under its top); the hoard stands above the bar', !hz.length || hz.every(f => f.ayak.x >= f.hazine.x0 && f.ayak.x <= f.hazine.x1 && f.ayak.y >= f.hazine.y0 - 2 && f.ayak.y <= f.hazine.y0 + 30 && f.hazine.y1 <= f.barUst + 1), { kare: hz.length, ayakEnUst: hz.length ? Math.min(...hz.map(f => f.ayak.y - f.hazine.y0)) : null, ayakEnAlt: hz.length ? Math.max(...hz.map(f => f.ayak.y - f.hazine.y0)) : null });
    const ic0 = (b, f) => b.x0 >= 0 && b.x1 <= f.W && b.y0 >= 0 && b.y1 <= f.barUst + 1;
    ok('knot and tag: inside the screen and above the bar on every frame', idle.every(f => f.kunye && f.govde && ic0(f.kunye, f) && ic0(f.govde, f)), { kunyeAlt: Math.max(...idle.map(f => f.kunye ? f.kunye.y1 : 0)), barUst });
    const fr = idle.filter(f => f.fareler && f.fareler.length);
    ok('gang rats: all inside the screen and above the bar, their feet on the floor band (back and front row, spread <= 10 px)', fr.length > 50 && fr.every(f => f.fareler.every(b => ic0(b, f)) && Math.max(...f.fareAyak) - Math.min(...f.fareAyak) <= 10), { kare: fr.length, adet: fr.length ? fr[fr.length - 1].fareler.length : 0, ayakYayilim: fr.length ? Math.max(...fr.map(f => Math.max(...f.fareAyak) - Math.min(...f.fareAyak))) : null });
    const ust = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    ok('gang rats: none stands in front of the tag', fr.every(f => f.fareler.every(b => ust(b, f.kunye) < 0.05 * (f.kunye.x1 - f.kunye.x0) * (f.kunye.y1 - f.kunye.y0))), {});
    kare.push({ bolum: 'idle', idle });
    // 2. each bonus intro: every frame from the start to the held frame, then the lid out
    for (const kind of ['race', 'court', 'king']) {
      mock.ayar({ force: { mystery: myId(kind) } }); await ac();
      await p.eval(`window.__tut = true; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
      await p.eval(`(async () => { const k = Kabuk.son; k.ozellik('mystery'); await new Promise(r => setTimeout(r, 50)); k.eylem('confirmOk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 50)); k.ui.closeAll(); })()`);
      p.eval('Kabuk.son.spin()').catch(() => {});
      let n = 0; while (n++ < 600 && !await p.eval('!!SahneOyun.sahneGiris')) await adim(p, 50);
      const sc = []; const T = await p.eval('SahneOyun.sahneGiris.D.T');
      while (sc.length < 200) { const f = JSON.parse(await p.eval(OLC)); sc.push(f); if (f.t == null || f.t > T + 0.5) break; await adim(p, 50); }
      await p.eval(`Kabuk.son.eylem('continue', { of: 'bonusintro' })`);
      for (let i = 0; i < 30; i++) { await adim(p, 50); const f = JSON.parse(await p.eval(OLC)); f.cikis = true; sc.push(f); }
      const ic = sc.filter(f => f.sZincirUst != null);
      ok(kind + ' scene: the chain top is above the screen top on every frame', ic.length > 20 && Math.max(...ic.map(f => f.sZincirUst)) < 0, { enAlcakUst: Math.max(...ic.map(f => f.sZincirUst)), kare: ic.length });
      ok(kind + ' scene: the ring stays in the claw on every frame (<= 6 px)', Math.max(...ic.map(f => f.sHalkaPence)) <= 6, { enCok: Math.max(...ic.map(f => f.sHalkaPence)) });
      const kr = ic.filter(f => f.sKral), dur = kr.filter(f => f.cikis || f.t >= 0.6);
      ok(kind + ' scene: the King never goes under the bar edge on any frame (entrance, hold, way out)', kr.every(f => f.sKral.y1 <= f.barUst + 1), { enAlt: Math.max(...kr.map(f => f.sKral.y1)), barUst: kr[0].barUst, kare: kr.length });
      ok(kind + ' scene: after the entrance swing (t >= 0.6 s) the King stays inside the screen sideways', dur.every(f => f.sKral.x0 >= -1 && f.sKral.x1 <= f.W + 1), { enSol: Math.min(...dur.map(f => f.sKral.x0)), enSag: Math.max(...dur.map(f => f.sKral.x1)), W: kr[0].W, girisEnSol: Math.min(...kr.map(f => f.sKral.x0)) });
      const tut = sc.filter(f => !f.cikis && f.t != null && f.t >= f.sTson && f.sYazi && f.sKral), bas = f => { const H = f.sKral.y1 - f.sKral.y0, w = 0.2 * (f.sKral.x1 - f.sKral.x0); return { x0: f.sAgiz.x - w, x1: f.sAgiz.x + w, y0: f.sAgiz.y - 0.24 * H, y1: f.sAgiz.y + 0.05 * H }; };
      const ort = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
      ok(kind + ' scene: on the held frame the free-spins count and its words keep off the King face (mouth to crown: from 24 % of his height above the mouth to 5 % under it, 40 % of his width)', tut.length > 0 && tut.every(f => f.sAgiz) && tut.every(f => ort(f.sYazi, bas(f)) === 0), { kare: tut.length, enCok: tut.length ? Math.max(...tut.map(f => Math.round(ort(f.sYazi, bas(f))))) : null });
      ok(kind + ' scene: the gang rats stay above the bar edge', Math.max(...sc.map(f => f.fareAlt || 0)) <= ic[0].barUst + 1, { enAlt: Math.max(...sc.map(f => f.fareAlt || 0)) });
      kare.push({ bolum: kind, sc });
      await p.eval('window.__tut = false');
    }
    sonuc.push({ hatalar: p.errors.slice(0, 6) });
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  fs.writeFileSync(path.join(QA, 'kanit', 'uc-olcum-' + W + 'x' + H + '.json'), JSON.stringify({ sonuc, kare }, null, 0));
  const kotu = sonuc.filter(x => x.ok === false).length; console.log(kotu ? kotu + ' FAIL' : 'all PASS', 'errors', JSON.stringify(sonuc[sonuc.length - 1].hatalar));
  process.exit(kotu ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
