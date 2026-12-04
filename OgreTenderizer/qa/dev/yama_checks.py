# One-off patch: Werewolf Curfew's checks.js -> Ogre Tenderizer (groups that name the werewolf's rules)
import re, sys
p = sys.argv[1]
s = open(p, encoding='utf8').read()


def rep(a, b):
    global s
    if a not in s:
        sys.exit('NOT FOUND: ' + a[:90])
    s = s.replace(a, b, 1)


def blok(bas, son, yeni):
    """replace from the line starting `bas` up to (not including) `son`"""
    global s
    i = s.index(bas); j = s.index(son, i)
    s = s[:i] + yeni + s[j:]


# kurulum: the ogre's assembly
blok("    // the mascot repaint (2 Dec night", "    const man = ['ui/ses/manifest.json'",
'''    // the ogre (rule 29, chef note 3): torso behind the rail frame (z 3.5 on the board), head on the torso, both arms behind the
    // torso (they come out from under the shoulder fur), each hand on its arm, jaw/lids/cap on the head; exactly two arms, nothing loose
    const mk = JSON.parse(fs.readFileSync(path.join(GAME, 'assets', 'maskot.json'), 'utf8')), z = n => (mk.parts.find(q => q.name === n) || {}).z;
    const par = n => (mk.parts.find(q => q.name === n) || {}).parent, adlar0 = mk.parts.map(q => q.name);
    t('ogre assembly: torso behind the frame, arms behind the torso (under the fur), hands on their arms, head parts on the head, two arms, nothing loose',
      [z('torso') < 3.5, z('armR') < z('torso'), z('armL') < z('torso'), par('head'), par('armR'), par('armL'), par('handR'), par('handL'), par('jaw'), par('cap'), adlar0.filter(n => /^arm/.test(n)).length,
        adlar0.filter(n => /spl|rim|forearm|shoulder|^hand$/.test(n))],
      [true, true, true, 'torso', 'torso', 'torso', 'armR', 'armL', 'head', 'head', 2, []]);
''')
rep("the werewolf is in its idle state", "the ogre is in its idle state")

# yer: the rail instead of the door
rep("ok('9:16: the door frame stays on the screen and above the bar'", "ok('9:16: the rail frame stays on the screen and above the bar'")

# tur: the scale instead of the moon
rep("t('winning spin: hooks in order (one win when the moon pays), the round total reaches the shell'", "t('winning spin: hooks in order, the round total reaches the shell'")
rep("""    t('the moon window shows the book\\'s phase after the lines', await J('Sahne.test.durum().oyun.ay'), sonAy(b));
    const so = (await sahne()).oyun.sayac;
    ok('every winning line was raked on the stage and the moon climbed one phase per line', so.kazima >= satir(b).length && so.ay >= satir(b).length, so);""",
"""    t('the brass scale shows the book\\'s level after the spin (a base spin weighs nothing)', await J('Sahne.test.durum().oyun.seviye'), sonSeviye(b));
    const so = (await sahne()).oyun.sayac;
    ok('every winning line was sliced on the stage', so.satir >= satir(b).length, so);""")
rep("const izinli = kb.events.filter(e => e.type === 'moonWin').map(e => MONEY.format(MONEY.payout(bet, e.paid), 'USD', { win: true }));",
    "const izinli = kb.events.filter(e => e.type === 'spinWin').map(e => MONEY.format(MONEY.payout(bet, e.paid), 'USD', { win: true }));")
rep("2 decimals mid-count, the moon total and the end exact", "2 decimals mid-count, the spin total and the end exact")

# bonus: Market Day
rep("['Curfew Bell', String(tr.spins)]", "['Market Day', String(tr.spins)]")
rep("""await kadar('SahneOyun.durum.bonus === "bell"', 15000)""", """await kadar('Sahne.test.durum().oyun.bonus === "market"', 15000)""")

# pence/dolunay/gizli/mystery/gece/sifir -> satir/tartim/dozen/gizli/mystery/chop/sifir
blok("  // claws: the werewolf rams them", "  async skip() {", r'''  // cleavers: the ogre chops them into the cells as the spin lands; their values come from the events (never fixed)
  async satir() {
    const b = kitap('base', ID.satir), r = ilk(b);
    yeni({ force: { base: ID.satir } }); await ac();
    await p.eval(`window.__etk = []; const T = SahneOyun.tahta, eski = T.etiket.bind(T); T.etiket = function (c, r, txt, o) { window.__etk.push([c, r, String(txt)]); return eski(c, r, txt, o); }; 1`);
    await spin();
    const etk = await J('window.__etk'), so = (await sahne()).oyun.sayac;
    const bek = r.cleavers.map(w => [w.c, w.r, 'x' + w.mult]);
    ok('cleavers: every cleaver of the book is chopped in on the stage with its own value label (' + bek.map(x => x[2]).join(' ') + ')', bek.every(x => etk.some(e => e[0] === x[0] && e[1] === x[1] && e[2].replace(/\s/g, '').toLowerCase().includes(x[2]))) && so.atis >= 1, { bek, etk: etk.slice(0, 8), atis: so.atis });
    t('cleavers: the round pays the book', (await oyun()).son.final.win, b.payoutMultiplier);
    hataYok();
  },
  // the signature moment (chef note 4): within 30 s of the first frame the ogre chops a cleaver into the rail while idle
  async ilk30() {
    yeni(); await ac({ sahneHiz: 1, hizli: null });
    const t0 = Date.now(), gordu = await kadar('Sahne.test.durum().oyun.sayac.bostaAtis >= 1', 30000);
    ok('first 30 s: the ogre chops a cleaver into the rail while the player waits (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)', gordu, await J('Sahne.test.durum().oyun.sayac'));
    hataYok();
  },
  // the Weigh-In (the extra bonus): prime cuts are thrown on the scale, it climbs level by level, every level adds 3 spins
  async tartim() {
    const b = kitap('market', ID.tartim), lv = b.events.filter(e => e.type === 'levelUp'), wi = b.events.filter(e => e.type === 'weighIn');
    yeni({ force: { market: ID.tartim }, balance: 100000 * S }); await ac();
    await p.eval(`window.__sev = []; setInterval(() => { const o = Sahne.test.durum().oyun; if (o.bonus === 'market' && window.__sev[window.__sev.length - 1] !== o.seviye) window.__sev.push(o.seviye); }, 30)`);
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="market"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta(300000);
    const o = await oyun(), so = (await sahne()).oyun.sayac, sev = await J('window.__sev');
    const geri = sev.filter((v, i) => i && v < sev[i - 1]);
    t('Weigh-In: every weigh-in and level-up of the book is played (' + wi.length + ' / ' + lv.length + '); the scale only climbs (' + sev.join(' ') + ') and ends at the book\'s level',
      [so.tartim, so.seviye, geri.length, sev[sev.length - 1]], [wi.length, lv.length, 0, b.events.find(e => e.type === 'fsEnd').level]);
    t('Weigh-In: each level\'s +' + E.LEVELS.spins + ' spins reach the shell as a retrigger; the total is the book\'s', [o.kanca.filter(k => k === 'retrigger').length >= lv.length, o.son.bonusEnd.win, o.son.final.win], [true, b.events.find(e => e.type === 'fsEnd').win, b.payoutMultiplier]);
    t('Weigh-In: the scale is back to empty after the bonus', await J('Sahne.test.durum().oyun.seviye'), 0);
    hataYok();
  },
  // Butcher's Dozen: cleavers stay where they strike (sticky) until the bonus ends; the scale starts at Heavy
  async dozen() {
    const b = kitap('dozen', ID.dozen), f = fr(b);
    const enCok = Math.max(...f.map(r => new Set(r.sticky.concat(r.cleavers).map(w => w.c + ':' + w.r)).size));
    yeni({ force: { dozen: ID.dozen }, balance: 100000 * S }); await ac();
    await p.eval(`window.__yap = 0; window.__sev = []; setInterval(() => { const o = Sahne.test.durum().oyun; window.__yap = Math.max(window.__yap, o.yapiskan); if (o.bonus === 'dozen') window.__sev.push(o.seviye); }, 40)`);
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="dozen"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta(300000);
    const o = await oyun(), sev = await J('[...new Set(window.__sev)]');
    t('Butcher\'s Dozen: the most sticky cleavers on the board = the book\'s (' + enCok + '); the scale never below Heavy (' + E.T.fs.dozen.start + ') in the bonus; total = book', [await J('window.__yap'), sev.every(v => v >= E.T.fs.dozen.start), o.son.bonusEnd.win, o.son.final.win], [enCok, true, b.events.find(e => e.type === 'fsEnd').win, b.payoutMultiplier]);
    t('Butcher\'s Dozen: the sticky cleavers are cleared after the bonus', await J('Sahne.test.durum().oyun.yapiskan'), 0);
    hataYok();
  },
  async gizli() {
    const b = kitap('mystery', ID.ban), son = b.events.find(e => e.type === 'fsEnd'), ot = b.events.filter(e => e.type === 'overtime').length;
    yeni({ force: { mystery: ID.ban }, balance: 100000 * S }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150);
    await p.eval(`${K}.ui.closeAll()`);
    p.eval(`${K}.spin()`);
    ok('Ogre\'s Banquet: the rail drops a sixth row, the board is 6 x 6 during the bonus', await kadar('Sahne.test.durum().oyun.satir === 6', 120000), await J('Sahne.test.durum().oyun.satir'));
    const k = (await sahne()).oyun.kutu, f = (await oyun()).bolge.free;
    ok('Ogre\'s Banquet: with 6 rows the rail still fits the free area above the bar', k.y >= f.y - 1 && k.y + k.h <= f.y + f.h + 1 && k.satir === 6, { kutu: k, free: f });
    ok('Ogre\'s Banquet plays its own music (hidden)', (await sahne()).oyun.muzik === 'hidden');
    await bosta(400000);
    const o = await oyun(), s2 = (await sahne()).oyun;
    t('Ogre\'s Banquet from Mystery: no Mystery card; 5+ BONUS land; the bonus card names it; total >= the ' + E.T.fs.banquet.floor / 100 + 'x floor; ' + ot + ' overtime spin(s) shown; the board is 5 rows again',
      [o.kanca.includes('mystery'), ilk(b).bonus.length >= 5, o.son.bonusStart && o.son.bonusStart.kind, o.son.bonusEnd.win, son.win >= E.T.fs.banquet.floor, (s2.sayac.uzatma || 0) === ot, o.son.final.win, s2.satir],
      [false, true, 'banquet', son.win, true, true, b.payoutMultiplier, 5]);
    t('balance after Ogre\'s Banquet = RGS', (await durum()).balance, 100000 * S - 300 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },
  async mystery() {
    const izle = `window.__myKart = 0; clearInterval(window.__myIz); window.__myIz = setInterval(() => { if (${K}.ui.isOpen('mystery') || document.querySelector('[data-ui="mystery-card"]')) window.__myKart++; }, 20)`;
    const b = kitap('mystery', ID.bos), r0 = b.events.find(e => e.type === 'reveal');
    yeni({ force: { mystery: ID.bos } }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await p.eval(izle);
    await spin();
    const o = await oyun(), s = (await sahne()).oyun, ses = await J('SahneOyun.sesGunluk');
    t('blank Mystery: the Mystery card never opens, hooks.mystery is never called, no bonus follows', [await J('window.__myKart'), o.kanca.includes('mystery'), o.kanca.includes('bonusStart')], [0, false, false]);
    t('blank Mystery: BONUS counted on the board = the book\'s (the 2 of reels 1-2)', [s.sayac.bonusSay, r0.bonus.length, r0.board.flat().filter(x => x === 'S').length], [[2], 2, 2]);
    ok('blank Mystery: with 2 BONUS on screen the reels still turning slow down (anticipation)', (ses.anticipation || 0) > 0, ses.anticipation || 0);
    ok('blank Mystery: no win plaque in the middle of the board (no card, no big-win moment)', !(await J(`${K}.ui.isOpen('bigwin')`)) && !o.kanca.includes('bonusStart'));
    t('balance after a blank Mystery = RGS', (await durum()).balance, 1000 * S - 300 * S + b.payoutMultiplier * S / 100);
    // Mystery -> Market Day: 3 BONUS land, the kit's bonus card says which bonus
    const g = kitap('mystery', ID.myMarket), g0 = g.events.find(e => e.type === 'reveal');
    yeni({ force: { mystery: ID.myMarket }, balance: 10000 * S }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await p.eval(izle);
    await spin();
    const o2 = await oyun(), s2 = (await sahne()).oyun;
    t('Mystery -> Market Day: no Mystery card; 3 BONUS land; the bonus card names Market Day', [await J('window.__myKart'), o2.kanca.includes('mystery'), s2.sayac.bonusSay[0], g0.bonus.length, o2.son.bonusStart && o2.son.bonusStart.kind], [0, false, 3, 3, 'market']);
    t('balance after Mystery -> Market Day = RGS', (await durum()).balance, 10000 * S - 300 * S + g.payoutMultiplier * S / 100);
    hataYok();
  },
  // One Chop: one spin, exactly 3 cleavers, the scale jumps straight to a level, a winning line every time
  async chop() {
    const b = kitap('chop', ID.chop), r = ilk(b), j = b.events.find(e => e.type === 'scaleJump');
    yeni({ force: { chop: ID.chop }, balance: 100000 * S }); await ac();
    await p.eval(`${K}.ozellik('chop')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await spin();
    const o = await oyun(), so = (await sahne()).oyun;
    t('One Chop: one play in mode "chop"; 3 cleavers chopped in; the scale jumps to the book\'s level; it pays the book',
      [istek('/wallet/play').map(l => l.mode), r.cleavers.length, so.sayac.atis >= 1, so.sayac.olay.scaleJump || 0, o.son.final.win], [['chop'], 3, true, 1, b.payoutMultiplier]);
    ok('One Chop: the level the scale jumped to (' + (j && j.name) + ')', !!j && j.level >= 1);
    t('balance after One Chop = RGS', (await durum()).balance, 100000 * S - 100 * S + b.payoutMultiplier * S / 100);
    await p.eval(`${K}.ozellik('chop', false)`);
    hataYok();
  },
  // Market Day pays 0 in a very small share of rounds: the total card shows a clean zero, the round closes, nothing breaks
  async sifir() {
    if (!ID.sifir) return ok('Market Day with a 0 bonus: no such round in the searched ids (skipped)', true);
    const b = kitap('market', ID.sifir);
    yeni({ force: { market: ID.sifir }, balance: 100000 * S }); await ac({ hizli: null });
    await izle(['bonustotal-amount']);
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="market"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200);
    await bosta(240000);
    const o = await oyun(), iz = await izler();
    t('Market Day with a 0 bonus: the total card got 0, it read $0.00, the round total = the buy spin\'s own win', [o.son.bonusEnd && o.son.bonusEnd.win, (iz['bonustotal-amount'] || []).slice(-1)[0], o.son.final.win], [0, '$0.00', b.payoutMultiplier]);
    t('balance after a 0 Market Day = RGS', (await durum()).balance, 100000 * S - 100 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },
''')
rep("t('skip: the board shows the bonus\\'s last board and the moon its last phase', [await p.eval('SahneOyun.tahta.tahta()'), await J('Sahne.test.durum().oyun.ay')], [sonT, son.moon]);",
    "t('skip: the board shows the bonus\\'s last board and the scale its last level', [await p.eval('SahneOyun.tahta.tahta()'), await J('Sahne.test.durum().oyun.seviye')], [sonT, son.level]);")
rep("the title and the werewolf are off it", "the title and the ogre are off it")

# alim / ante
rep("const b = kitap('bell', E.katmanlar('bell')[0].taban + 7);\n    yeni({ force: { bell: b.id } }); await ac();",
    "const b = kitap('market', E.katmanlar('market')[0].taban + 7);\n    yeni({ force: { market: b.id } }); await ac();")
rep("['ante:toggle', 'night:toggle', 'bell:buy', 'full:buy', 'mystery:toggle']", "['fresh:toggle', 'chop:toggle', 'market:buy', 'dozen:buy', 'mystery:toggle']")
rep("tiklaSec('[data-ui=\"buy-item\"][data-id=\"bell\"] [data-ui=\"buy-item-action\"]');\n    t('confirmation", "tiklaSec('[data-ui=\"buy-item\"][data-id=\"market\"] [data-ui=\"buy-item-action\"]');\n    t('confirmation")
rep("t('bought bonus: one play in mode \"bell\" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['bell:' + S], ['bell'], true]);",
    "t('bought bonus: one play in mode \"market\" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['market:' + S], ['market'], true]);")
i = s.index('  async ante() {'); j = s.index('  async replay() {')
s = s[:i] + s[i:j].replace("'ante'", "'fresh'").replace('"ante"', '"fresh"').replace("data-id=\"ante\"", "data-id=\"fresh\"").replace('Ante switched on', 'Fresh Cuts switched on') + s[j:]
rep("yeni({ force: { ante: E.katmanlar('fresh')[0].taban + 3, base: ID.kayip } })", "yeni({ force: { fresh: E.katmanlar('fresh')[0].taban + 3, base: ID.kayip } })")
rep("t('social: the game\\'s social mode names are used (Howl first)', ad[0], 'Howl');", "t('social: the game\\'s mode names are used (Fresh Cuts first)', ad[0], E.MODES.fresh.label);")
rep("mode: 'ante', event: 1, amount: S, currency: 'XGC'", "mode: 'fresh', event: 1, amount: S, currency: 'XGC'")
rep("yeni({ force: { full: ID.maks }, balance: 100000 * S }); await ac();\n    await tikla('bar-buy'); await tiklaSec('[data-ui=\"buy-item\"][data-id=\"full\"]",
    "yeni({ force: { dozen: ID.maks }, balance: 100000 * S }); await ac();\n    await tikla('bar-buy'); await tiklaSec('[data-ui=\"buy-item\"][data-id=\"dozen\"]")
rep("// ambient emitters (embers by the lantern, motes) keep some particles alive: the bound is that, not 0; awake = 30 symbols + the werewolf (+ moon numbers)",
    "// ambient emitters (snow by the door, motes) keep some particles alive: the bound is that, not 0; awake = 30 symbols + the ogre (+ labels)")
rep("(30 symbols + the werewolf)", "(30 symbols + the ogre)")
open(p, 'w', encoding='utf8').write(s)
print('ok')
