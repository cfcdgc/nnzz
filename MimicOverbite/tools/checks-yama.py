"""One-off patch: turns the template's tools/checks.js into Mimic Overbite's checks (cluster + tumble + teeth, 7 x 6..8).
python tools/checks-yama.py   (idempotent: refuses when already patched)"""
import os, re, sys
p = os.path.join(os.path.dirname(__file__), 'checks.js')
s = open(p, encoding='utf8').read()
if 'MIMIC-PATCHED' in s:
    print('already patched'); sys.exit(0)

def rep(a, b, n=1):
    global s
    if s.count(a) < 1:
        raise SystemExit('pattern not found: ' + a[:80])
    s = s.replace(a, b) if n == 0 else s.replace(a, b, n)

rep("   Groups: kurulum acilis kurallar tur bonus skip slam turbo otomatik alim ante replay social buyuk maks boyut marka ornek hata temizlik",
    "   Groups: kurulum acilis yer kurallar tur dis bonus gizli mystery tac skip slam turbo otomatik alim ante replay social buyuk maks boyut hata temizlik\n   (MIMIC-PATCHED: Mimic Overbite's rules, tools/checks-yama.py)")

# ---- ids with a wanted shape + the board a book ends on (tumbles applied)
a = s.index("const sade = b =>"); b = s.index("const kitap = (mode, id) => E.playRound(mode, id);")
s = s[:a] + r"""const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ID = {   // Mimic Overbite events (math/OLAYLAR.md)
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0),
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000 && b.events.filter(e => e.type === 'bite').length >= 2),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5 && b.payoutMultiplier < 1000),          // bet 0.10 pays a sub-cent amount
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 200000),                                  // 20x without a bonus
  bonus: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'feed') && b.payoutMultiplier < 2000 && !b.events.some(e => e.type === 'retrigger')),
  bonusBuyuk: kimlikBul('base', b => !sade(b) && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP),
  uzun: kimlikBul('base', b => b.events.some(e => e.type === 'retrigger' && e.add > 0)),
  maks: kimlikBul('gold', b => b.payoutMultiplier === E.WINCAP, 60000),
  altin: kimlikBul('base', b => sade(b) && b.events.some(e => e.type === 'bite' && e.teeth.some(v => v >= 10)) && b.payoutMultiplier < 3000),       // a tooth turns gold
  acik: kimlikBul('mystery', b => b.events[0].kind === 'open' && b.events.some(e => e.type === 'jawOpen' && e.reason === 'retrigger')),           // Open Wide, the jaw opens to 8
  bos: kimlikBul('mystery', b => b.events[0].kind === 'none'),
  tac: kimlikBul('crown', b => b.payoutMultiplier < 5000 && b.events[0].teeth.some(v => v >= 100)),
};
// the board a book shows at its end: the last opening drop with every later tumble applied (Motor.tumbleBoard)
const sonTahta = b => { let t = null; for (const e of b.events) { if (e.type === 'reveal') t = e.board; else if (e.type === 'tumble' && t) t = E.tumbleBoard(t, e.removed, e.drop); } return t; };
const sonDis = b => { let d = null; for (const e of b.events) if (e.teeth && e.type !== 'crown') d = e.teeth; return d; };
""" + s[b:]

# ---- kurulum: sounds of every handler exist in the packs
rep("    t('every engine symbol has a definition', E.SYMBOLS.filter(s => !defs.some(f => path.basename(f) === s + '.json')), []);",
    """    t('every engine symbol has a definition', E.SYMBOLS.filter(s => !defs.some(f => path.basename(f) === s + '.json')), []);
    const man = ['ui/ses/manifest.json', 'assets/ses/manifest.json'].map(f => JSON.parse(fs.readFileSync(path.join(GAME, f), 'utf8')));
    const W = {}; new Function('window', fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8'))(Object.assign(W, { Sahne: {}, location: { search: '' } }));
    const adlar = [...new Set(Object.values(W.SahneOyun.OLAY_SES).flat())];
    const var_ = a => a.startsWith('music:') ? man.some(m => m.music && m.music[a.slice(6)]) : man.some(m => m.events && m.events[a] && ((m.events[a].files && m.events[a].files.length) || m.events[a].alias));
    t('every sound the handlers play is in a pack with files (' + adlar.length + ' names)', adlar.filter(a => !var_(a)), []);""")

# ---- acilis: 42 cells
rep("t('a full board of symbol actors', await p.eval('SahneOyun.tahta.tahta().flat().filter(Boolean).length'), 20);",
    "t('a full board of symbol actors (7 x 6)', await p.eval('SahneOyun.tahta.tahta().flat().filter(Boolean).length'), 42);")
rep("const yasam = await p.eval('(() => { let n = 0; for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) { const a = SahneOyun.tahta.aktor(c, r); if (a && a.klip === \"idle\") n++; } return [n, Sahne.Kukla.uyanikSayisi(), SahneOyun.maskot.durum]; })()');\n    ok('idle life: every symbol loops its idle clip, the mascot is in its idle state', yasam[0] === 20 && yasam[1] >= 20 && yasam[2] === 'idle', yasam);",
    "const yasam = await p.eval('(() => { let n = 0; for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) { const a = SahneOyun.tahta.aktor(c, r); if (a && a.klip === \"idle\") n++; } return [n, Sahne.Kukla.uyanikSayisi(), SahneOyun.maskot.durum]; })()');\n    ok('idle life: every symbol loops its idle clip, the chest is in its idle state', yasam[0] === 42 && yasam[1] >= 42 && yasam[2] === 'idle', yasam);")

# ---- new group: layout rules of the chief (frame >= 74 % H, cell >= 76, frame above the bar, logo, nothing touches the bar)
rep("  // the rules page with every section scrolled to", r"""  async yer() {
    yeni(); await ac();
    const k = (await sahne()).oyun.kutu, bar = await J(`(() => { const r = document.querySelector('[data-ui="bar"]').getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; })()`);
    ok('16:9: board + frame take at least 74 % of the height (' + (k.h / 720 * 100).toFixed(1) + ' %)', k.h / 720 >= 0.74, k);
    ok('16:9: the cell is at least 76 px (' + k.hucre.toFixed(1) + ')', k.hucre >= 76 - 0.01, k.hucre);
    ok('16:9: the chest ends above the bar with room to breathe (' + (bar.y - (k.y + k.h)).toFixed(1) + ' px)', bar.y - (k.y + k.h) >= 5, { alt: k.y + k.h, bar: bar.y });
    ok('16:9: the board is centred', Math.abs(k.x + k.w / 2 - 640) < 2, k.x + k.w / 2);
    ok('16:9: the logo sits top left, about 20 % of the width', k.logo.x < 40 && k.logo.y < 40 && Math.abs(k.logo.w / 1280 - 0.2) <= 0.02, k.logo);
    const dokunan = await J(`(() => { const bar = document.querySelector('[data-ui="bar"]').getBoundingClientRect(), out = [];
      const yokla = (ad, o) => { if (!o || !o.visible || !o.worldVisible) return; const b = o.getBounds(), k = Sahne.yerlesim, x = k.x + b.x * k.k, y = k.y + b.y * k.k, w = b.width * k.k, h = b.height * k.k;
        if (x < bar.right && x + w > bar.left && y < bar.bottom && y + h > bar.top) out.push(ad); };
      Sahne.katman.arka.children.forEach((c, i) => (c.children || []).forEach((o, j) => yokla('arka' + i + '.' + j, o))); yokla('sandik', SahneOyun.sandik); return out; })()`);
    t('nothing of the scene touches the bar (chest, gold piles, chains)', dokunan.filter(a => a !== 'arka0.0' && a !== 'arka0.1'), []);
    const tongue = await J(`(() => { const m = SahneOyun.maskot, p = m.parca('tongueA'); return [p ? (p.visible && p.alpha > 0.01) : null, m.durum]; })()`);
    ok('the tongue rests inside the mouth (hidden) while the chest idles', tongue[0] === false && tongue[1] === 'idle', tongue);
    await p.size(720, 1280, false); await kadar('innerWidth === 720', 4000); await sleep(400);
    const kp = (await sahne()).oyun.kutu, fp = (await oyun()).bolge.free;
    ok('9:16: the chest (hinges included) stays on the screen and above the bar', kp.x >= 0 && kp.x + kp.w <= 720 && kp.y + kp.h <= fp.y + fp.h + 1, { kutu: kp, free: fp });
    ok('9:16: the logo is above the chest and does not cover the eyes', kp.logo.y + kp.logo.h <= kp.y + 8, { logo: kp.logo, kutu: kp });
    await p.size(1280, 720, false); await sleep(300);
    hataYok();
  },

  // the rules page with every section scrolled to""")

# ---- tur: board after tumbles, teeth, sub-cent
rep("t('the board shows the book\\'s board', await p.eval('SahneOyun.tahta.tahta()'), b.events[0].board);\n    const m = kitap('base', ID.carpan); mock.ayar({ force: { base: ID.carpan } }); await spin();\n    t('Wild multipliers are shown on their cells', await J('Sahne.test.durum().oyun.rozet'), m.events[0].wilds.length);",
    "t('the board shows the book\\'s last board (tumbles applied)', await p.eval('SahneOyun.tahta.tahta()'), sonTahta(b));\n    t('the teeth show the book\\'s last teeth', await J('Sahne.test.durum().oyun.disler'), sonDis(b));\n    const so = (await sahne()).oyun.sayac;\n    ok('every bite was played on the stage (the lid slammed, teeth climbed, energy flowed to the teeth)', so.isirik >= b.events.filter(e => e.type === 'bite').length && so.dis > 0 && so.akis > 0, so);")

# ---- new groups: dis (gold), gizli (Open Wide), mystery (blank), tac (Gold Crown)
rep("  async skip() {", r"""  async dis() {
    const b = kitap('base', ID.altin);
    yeni({ force: { base: ID.altin } }); await ac(); await spin();
    const d = await J('Sahne.test.durum().oyun.disler'), g = await J('SahneOyun.disler.map(x => [x.altinK, x.tac.visible, x.sayi.metin])');
    t('a tooth at x10 or more is gold, under x10 ivory; the number is the tooth\'s value', g.map((x, c) => [x[0] === 1, x[2]]), sonDis(b).map(v => [v >= 10, 'x' + v]));
    t('the teeth after the round = the engine\'s', d, sonDis(b));
    yeni({ force: { base: ID.kayip } }); await p.eval('Kabuk.son.spin()'); await bosta();
    t('the next base spin brings every tooth back to ivory x1', await J('SahneOyun.disler.map(x => [x.altinK, x.tac.visible, x.sayi.metin])'), Array(7).fill([0, false, 'x1']));
    hataYok();
  },

  async gizli() {
    const b = kitap('mystery', ID.acik), jaws = b.events.filter(e => e.type === 'jawOpen');
    yeni({ force: { mystery: ID.acik }, balance: 100000 * S }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150);
    await p.eval(`${K}.ui.closeAll()`);
    p.eval(`${K}.spin()`);
    ok('Open Wide: the jaw opens to 8 rows during the bonus', await kadar('Sahne.test.durum().oyun.satir === 8', 120000), await J('Sahne.test.durum().oyun.satir'));
    const k = (await sahne()).oyun.kutu, f = (await oyun()).bolge.free;
    ok('Open Wide: with 8 rows the chest still fits the free area above the bar', k.y >= f.y - 1 && k.y + k.h <= f.y + f.h + 1 && k.satir === 8, { kutu: k, free: f });
    ok('Open Wide plays its own music (hidden)', (await sahne()).oyun.muzik === 'hidden');
    await bosta(240000);
    const o = await oyun(), s2 = (await sahne()).oyun;
    t('Open Wide: hooks (mystery card picked "open", bonus card, total card, final); the jaw closes to 6 rows', [o.son.mystery && o.son.mystery.picked, o.kanca.includes('bonusStart'), o.son.bonusEnd.win, o.son.final.win, s2.satir, s2.sayac.cene >= jaws.length + 1],
      ['open', true, b.events.find(e => e.type === 'fsEnd').win, b.payoutMultiplier, 6, true]);
    t('balance after Open Wide = RGS', (await durum()).balance, 100000 * S - 300 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async mystery() {
    const b = kitap('mystery', ID.bos);
    yeni({ force: { mystery: ID.bos } }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('Mystery: the kit\'s card opens', await kadar(`${K}.ui.isOpen('mystery')`, 20000));
    const kart = await J(`[...document.querySelectorAll('[data-ui="mystery-card"]')].map(e => e.dataset.id)`);
    await p.eval('window.__tut = false'); await bosta();
    const o = await oyun();
    t('Mystery: four outcomes on the card, the blank one picked; no bonus follows', [kart.length >= 4, o.son.mystery.picked, o.kanca.includes('bonusStart')], [true, 'blank', false]);
    t('balance after a blank Mystery = RGS', (await durum()).balance, 1000 * S - 300 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async tac() {
    const b = kitap('crown', ID.tac);
    yeni({ force: { crown: ID.tac }, balance: 100000 * S }); await ac();
    await p.eval(`${K}.ozellik('crown')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await spin();
    const o = await oyun(), so = (await sahne()).oyun;
    t('Gold Crown: one play in mode "crown"; it pays; the crowns of x100+ teeth stand', [istek('/wallet/play').map(l => l.mode), o.son.final.win > 0, await J('SahneOyun.disler.map(x => x.tac.visible)')], [['crown'], true, sonDis(b).map(v => v >= 100)]);
    t('balance after Gold Crown = RGS', (await durum()).balance, 100000 * S - 100 * S + b.payoutMultiplier * S / 100);
    await p.eval(`${K}.ozellik('crown', false)`);
    hataYok();
  },

  async skip() {""")

rep("const b = kitap('base', ID.bonusBuyuk), son = b.events.find(e => e.type === 'fsEnd'), sonTahta = b.events.filter(e => e.type === 'reveal').pop().board;",
    "const b = kitap('base', ID.bonusBuyuk), son = b.events.find(e => e.type === 'fsEnd'), sonT = sonTahta(b);")
rep("t('skip: the board shows the bonus\\'s last board', await p.eval('SahneOyun.tahta.tahta()'), sonTahta);",
    "t('skip: the board shows the bonus\\'s last board (tumbles applied) and its last teeth', [await p.eval('SahneOyun.tahta.tahta()'), await J('Sahne.test.durum().oyun.disler')], [sonT, son.teeth]);")

# ---- bonus card name / spins from the book
rep("t('bonus card: name and spins from the game', [await metin('bonusintro-name'), await metin('bonusintro-spins-value')], ['Free Spins', '8']);",
    "const tr = b.events.find(e => e.type === 'fsTrigger');\n    t('bonus card: name and spins from the game', [await metin('bonusintro-name'), await metin('bonusintro-spins-value')], ['Feeding Time', String(tr.spins)]);")
rep("ok('bonus runs in the bonus look (stage flag set after the transition)', await kadar('SahneOyun.durum.bonus === true', 15000));",
    "ok('bonus runs in the bonus look (stage flag set after the transition)', await kadar('SahneOyun.durum.bonus === \"feed\"', 15000));")
rep("t('two transitions (in and out); the stage is back in the base look', [s.oyun.sayac.gecis - once.oyun.sayac.gecis, s.oyun.bonus, d.bonus], [2, false, null]);",
    "t('two transitions (in and out); the stage is back in the base look', [s.oyun.sayac.gecis - once.oyun.sayac.gecis, s.oyun.bonus, d.bonus], [2, null, null]);")

# ---- buy menu of this game
rep("t('feature menu: the game\\'s cards with prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui=\"buy-item\"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')], [true, ['ante:toggle', 'bonus:buy'], ['$2.00', '$100.00']]);",
    "t('feature menu: the game\\'s cards with prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui=\"buy-item\"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')], [true, ['ante:toggle', 'crown:toggle', 'feed:buy', 'gold:buy', 'mystery:toggle'], ['$3.00', '$100.00', '$100.00', '$300.00', '$300.00']]);")
rep("const b = kitap('feed', E.katmanlar('feed')[0].taban + 7);\n    yeni({ force: { bonus: b.id } }); await ac();",
    "const b = kitap('feed', E.katmanlar('feed')[0].taban + 7);\n    yeni({ force: { feed: b.id } }); await ac();")

# ---- social name, max win in Gold Fillings, the template's example group goes
rep("t('social mode: the game\\'s social names are used and the shell finds no restricted word in the game\\'s texts', [ad[0], await J(`${K}.test.uyarilar`)], ['Ante Boost', []]);",
    "t('social mode: the game\\'s social names are used and the shell finds no restricted word in the game\\'s texts', [ad[0], await J(`${K}.test.uyarilar`)], ['Extra Bait', []]);")
rep("yeni({ force: { bonus: ID.maks }, balance: 100000 * S }); await ac();\n    await tikla('bar-buy'); await tiklaSec('[data-ui=\"buy-item\"][data-id=\"feed\"] [data-ui=\"buy-item-action\"]');",
    "yeni({ force: { gold: ID.maks }, balance: 100000 * S }); await ac();\n    await tikla('bar-buy'); await tiklaSec('[data-ui=\"buy-item\"][data-id=\"gold\"] [data-ui=\"buy-item-action\"]');")
rep("[true, true, E.WINCAP, 100000 * S - 100 * S + E.WINCAP * S / 100]);", "[true, true, E.WINCAP, 100000 * S - 300 * S + E.WINCAP * S / 100]);")
a = s.index("  async marka() {"); b = s.index("  async hata() {")
s = s[:a] + s[b:]
rep("[[b.payoutMultiplier], 0, 0, b.events[0].board]);", "[[b.payoutMultiplier], 0, 0, sonTahta(b)]);")
open(p, 'w', encoding='utf8').write(s)
print('checks.js patched')
