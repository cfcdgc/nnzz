#!/usr/bin/env node
/* The chef's one contact sheet: qa/SEF-TABAKA.jpg (+ the frames in qa/tabaka/).
     node tools/tabaka.js [--port 8916]
   Frames (manual clock, real game on the mock RGS, muted): welcome, idle board, a tongue win, the Smash Round, the Lights Out
   intro scene, a big win, the chameleon full size at rest and in his most extreme pose (the hammer swing), the feature menu,
   the bar on a phone (390x844) and in a popout (400x225), the cover (store/onizleme-3x4.png). Rounds found with the engine. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 6), K = 'Kabuk.son', OUT = path.join(QA, 'tabaka');
const E = require(path.join(ROOT, 'engine.js'));
const var_ = (b, t) => b.events.some(e => e.type === t);
const ID = {
  dil: kimlikBul('base', b => { const t = b.events.find(e => e.type === 'tongue'), w = b.events.find(e => e.type === 'win'); return t && w && t.wilds.length >= 2 && w.runs.some(r => r.mult > 1) && !var_(b, 'smashStart') && !var_(b, 'fsTrigger'); }),
  smash: kimlikBul('base', b => var_(b, 'smashStart') && !var_(b, 'fsTrigger') && b.payoutMultiplier >= 2000 && b.events.some(e => e.type === 'smashSpin' && e.level != null), 200000),
  lights: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'lights') && !var_(b, 'smashStart')),
};
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function kadar(p, expr, maxMs, dt) { for (let t = 0; t < maxMs; t += (dt || 100)) { if (await p.eval(expr)) return true; await adim(p, dt || 100); } return !!await p.eval(expr); }
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  tmpOn(); let p, mock; const kare = [];
  const cek = async (ad, etiket) => { const f = path.join(OUT, ad + '.jpg'); await p.shot(f); kare.push([f, etiket]); console.log('tabaka: ' + ad + ' ' + new Date().toISOString().slice(11, 19)); };
  try {
    mock = await mockBaslat({ port: PORT }); p = await cdp().open({ width: 1280, height: 720 });
    // 1 welcome: the 0.4.0 intro (cards in, layers moving)
    // the shell resolves (window.__hazir) only after the player leaves the intro: wait for the intro, let it load, take it, tap through
    await p.goto(mock.url({ clock: 'manual', hizli: 1, mute: 1 }));
    if (!await p.until('window.__hata || (window.Kabuk && Kabuk.son && Kabuk.son.ui.isOpen("intro"))', 40000)) throw new Error('no intro');
    for (let i = 0; i < 16; i++) { await adim(p, 400); await new Promise(r => setTimeout(r, 400)); }
    await cek('01-giris', 'welcome');
    for (let i = 0; i < 30 && !await p.eval('!!(window.__hazir || window.__hata)'); i++) { await p.click(640, 360); await adim(p, 600); await new Promise(r => setTimeout(r, 400)); }
    const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
    if (!await p.eval('!!window.__hazir')) throw new Error('not ready after the intro');
    await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = ${K}, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
    await adim(p, 1500); await adim(p, 2500); await cek('02-bosta', 'idle board');
    // 3 a tongue win
    mock.ayar({ force: { base: ID.dil } }); p.eval(`${K}.spin()`).catch(() => {});
    await kadar(p, '(SahneOyun.sayac.olay.win || 0) >= 1', 15000); await adim(p, 500); await cek('03-dil-kazanc', 'tongue win');
    await kadar(p, `!${K}.durum().busy`, 20000);
    // 4 Smash Round, 6 big win (same round)
    await p.eval('window.__tut = true');
    mock.ayar({ force: { base: ID.smash } }); p.eval(`${K}.spin()`).catch(() => {});
    await kadar(p, '(SahneOyun.sayac.olay.smashSpin || 0) >= 2', 30000); await adim(p, 300); await cek('04-smash', 'Smash Round');
    // ?hizli=1 closes the big win card at once: hold it open (test only) until it is taken
    await p.eval(`(() => { const u = ${K}.ui, c0 = u.close.bind(u); window.__bwKapat = () => { window.__bwTut = false; c0('bigwin'); }; window.__bwTut = true;
      u.close = n => { if (n === 'bigwin' && window.__bwTut) return; return c0(n); }; return true; })()`);
    // the Smash total card waits for a tap before the big win card: continue every card but the big win
    const buyuk = await kadar(p, `(() => { const d = ${K}.durum(); if (d.bekleyen && d.bekleyen !== 'bigwin') ${K}.eylem('continue', { of: d.bekleyen }); return ${K}.ui.isOpen('bigwin'); })()`, 40000);
    await adim(p, 1500); if (buyuk) await cek('06-buyuk', 'big win'); else console.log('tabaka: no big win card');
    await p.eval('window.__bwKapat(), window.__tut = false, true'); await kadar(p, `!${K}.durum().busy`, 40000, 200);
    // 5 bonus intro scene (held on its last frame)
    await p.eval('window.__tut = true');
    mock.ayar({ force: { base: ID.lights } }); p.eval(`${K}.spin()`).catch(() => {});
    await kadar(p, 'SahneOyun.sahneGiris && SahneOyun.sahneGiris.hazir', 40000); await adim(p, 400); await cek('05-bonus-giris', 'bonus intro');
    await p.eval('window.__tut = false');
    await kadar(p, '(SahneOyun.sayac.olay.fsSpin || 0) >= 2', 30000); await adim(p, 600); await cek('05b-bonus', 'Lights Out spin');
    await p.eval(`(${K}.gec && ${K}.gec(), true)`); await kadar(p, `!${K}.durum().busy`, 40000, 200); await adim(p, 1500);
    // 7 the chameleon full size: rest and the hammer swing (most extreme pose)
    const kirp = await p.eval(`(() => { const b = SahneOyun.maskot.view.getBounds(), r = Sahne.app.canvas.getBoundingClientRect(), k = r.width / Sahne.app.renderer.width * (Sahne.app.renderer.resolution || 1); return [Math.max(0, b.x * k + r.left - 20), Math.max(0, b.y * k + r.top - 20), b.width * k + 40, b.height * k + 40].map(Math.round); })()`);
    await cek('07a-maskot-dinlenme', 'mascot at rest'); kare[kare.length - 1].push(kirp);
    // the clip's promise ends on the stepped clock: do not await it
    await p.eval(`(SahneOyun.maskot.tepki('smash', { oncelik: 9 }), true)`);
    await adim(p, 420); await cek('07b-maskot-uc', 'hammer swing (extreme)'); kare[kare.length - 1].push(kirp);
    await adim(p, 1500);
    // 8 feature menu
    await p.eval(`document.querySelector('[data-ui="bar-buy"]').click()`); await adim(p, 900); await cek('08-alim', 'feature menu');
    await p.eval(`${K}.ui.closeAll()`); await adim(p, 400);
    // 9 bar on a phone and in a popout
    // touch emulation can stall headless screenshots (karar: ajan)
    await p.size(390, 844, false); await adim(p, 900); await cek('09a-telefon', 'phone 390x844');
    await p.size(400, 225, false); await adim(p, 900); await cek('09b-popout', 'popout 400x225');
    if (p.errors.length) console.log('page errors: ' + p.errors.slice(0, 4).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  kare.push([path.join(ROOT, 'store', 'onizleme-3x4.png'), 'cover 3:4']);
  const list = path.join(OUT, 'liste.json'); fs.writeFileSync(list, JSON.stringify(kare));
  const r = spawnSync('python', [path.join(__dirname, 'tabaka.py'), list, path.join(QA, 'SEF-TABAKA.jpg')], { encoding: 'utf8' });
  console.log((r.stdout || '') + (r.stderr || ''));
})().catch(e => { console.error(e); process.exit(2); });
