#!/usr/bin/env node
/* Picks example rounds for tests and proof from the PUBLISHED lookup tables (every id below can be served by the RGS)
   and writes math/ornek-turlar.json.   node math/ornekler.js
   Each example: { mode, id, payoutMultiplier, x (bets), note }. The rounds are replayed with engine.js to classify them. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const CAP = E.WINCAP;
const table = mode => fs.readFileSync(path.join(OUT, `lookUpTable_${mode}_0.csv`), 'utf8').trim().split('\n').map(l => { const p = l.split(','); return { id: +p[0], pay: +p[2] }; });
const out = {};
const put = (key, mode, b, note) => { if (!out[key] && b) out[key] = { mode, id: b.id, payoutMultiplier: b.payoutMultiplier, x: b.payoutMultiplier / 100, note }; };
// facts about a played round
function facts(b) {
  const ev = b.events, f = { kind: 'none', spins: 0, retriggers: 0, maxLines: 0, maxValue: 0, wilds: 0, scat0: ev[0].scatters, open: null, maxMult: 0, unpaid: 0, iouPaid: 0, maxTag: 0, sameCellTag: false, paidLedger: 0, capInOpen: false, value0: ev[0].value, through0: false, win0: 0, lines0: 0, pays0: 0 };
  let first = true, starts = 0;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (e.type === 'reveal') { if (e.value > f.maxValue) f.maxValue = e.value; const w = (e.board.match(/W/g) || []).length; if (first) f.wilds = w; if (e.tag !== undefined) { if (e.tag > f.maxTag) f.maxTag = e.tag; if (e.tag > e.value) f.sameCellTag = true; } }
    else if (e.type === 'win') {
      if (e.lines.length > f.maxLines) f.maxLines = e.lines.length;
      for (const l of e.lines) if (l.mult > f.maxMult) f.maxMult = l.mult;
      if (first) { f.win0 = e.win; f.pays0 = e.pays; f.lines0 = e.lines.length; f.through0 = e.lines.some(l => l.mult > 1); }
    }
    else if (e.type === 'fsTrigger') { f.kind = e.kind; starts = e.tags ? e.tags.length : 0; }
    else if (e.type === 'fsSpin') f.spins++;
    else if (e.type === 'retrigger') f.retriggers++;
    else if (e.type === 'ledger' && e.paid) f.iouPaid++;
    else if (e.type === 'fsEnd') { if (e.unpaid) f.unpaid = e.unpaid; if (e.ledger) f.paidLedger = e.ledger; }
    else if (e.type === 'wincap' && first) f.capInOpen = true;
    if (e.type === 'win' || e.type === 'fsTrigger' || e.type === 'finalWin' || e.type === 'wincap') first = false;
  }
  return f;
}
const best = {};
const keepBest = (key, mode, b, score, note) => { if (!best[key] || score > best[key].score) best[key] = { score, mode, b: { id: b.id, payoutMultiplier: b.payoutMultiplier }, note }; };

for (const mode of Object.keys(E.MODES)) {
  const rows = table(mode);
  for (const r of rows) {
    // only replay what can matter: every bonus / buy round up to a limit, and a slice of the plain spins
    const st = E.strataFor(mode)[E.stratumOf(mode, r.id)].key;
    const b = E.playRound(mode, r.id);
    if (b.payoutMultiplier !== r.pay) throw new Error('engine and table disagree on ' + mode + ' ' + r.id);
    const f = facts(b), x = b.payoutMultiplier / 100, M = mode + '_';
    if (b.payoutMultiplier === CAP) put(M + 'maksKazanc', mode, b, 'max win 5,000x (natural round)' + (f.capInOpen ? ', reached on the opening spin' : ''));
    if (mode === 'base' && st === 'none') {
      if (!b.payoutMultiplier) put('sifirKazanc', mode, b, 'no winning line');
      if (!b.payoutMultiplier && f.value0 >= 250) put('sifirKazanc_x250Gorundu', mode, b, 'the tag shows x' + f.value0 + ' and nothing pays (natural: value and board are independent)');
      if (b.payoutMultiplier && x < 1 && !f.through0) put('kucukKazanc', mode, b, 'small win below 1x, no line through the loupe');
      if (b.payoutMultiplier && x < 1 && f.through0) put('kucukKazanc_mercekten', mode, b, 'small win below 1x, a line through the loupe is multiplied');
      if (b.payoutMultiplier === 145) put('kurusAlti_0145', mode, b, '1.45x: at a 0.10 bet the win is 0.145 and must be shown in full');
      if (b.payoutMultiplier % 10 === 5 && x < 2) put('kurusAlti', mode, b, 'at a 0.10 bet the win has a third decimal (' + (x / 10).toFixed(3) + ') and must be shown in full');
      if (b.payoutMultiplier % 10 !== 0 && b.payoutMultiplier % 5 !== 0 && x < 1) put('kurusAlti_kucuk', mode, b, 'at a 0.10 bet: ' + (x / 10).toFixed(3));
      if (x >= 20 && x < 50) put('buyukKazanc_20x', mode, b, 'BIG DEAL tier (>= 20x), plain spin: line pay ' + f.pays0 / 100 + 'x times x' + f.maxMult);
      if (x >= 50 && x < 150) put('buyukKazanc_50x', mode, b, 'HUGE DEAL tier (>= 50x), plain spin: line pay ' + f.pays0 / 100 + 'x times x' + f.maxMult);
      if (x >= 150 && x < 1000) put('buyukKazanc_150x', mode, b, 'DAYLIGHT ROBBERY tier (>= 150x), plain spin: line pay ' + f.pays0 / 100 + 'x times x' + f.maxMult);
      if (f.scat0 === 2) put('ikiBilet_bonusYok', mode, b, 'two BONUS tickets, no bonus (tension is shown only for what is visible)');
      if (f.through0 && f.maxMult >= 250) put('x250Odedi', mode, b, 'a line through the loupe is paid x' + f.maxMult);
      keepBest('enCokHat_base', mode, b, f.lines0, 'most winning lines in one plain spin');
      keepBest('enCokWild_base', mode, b, f.wilds, 'most WILD symbols on a plain spin board');
    }
    if (E.isSpin(mode) && st !== 'none') {
      put(mode + '_tetik_' + st, mode, b, 'natural trigger of ' + st + ' with ' + f.scat0 + ' BONUS tickets');
    }
    if (mode === 'mystery') put('mystery_' + st, mode, b, 'Mystery Ticket result: ' + st);
    if (mode === 'offer') {
      keepBest('finalOffer_enDusuk', mode, b, -b.payoutMultiplier, 'the lowest Final Offer buy in the table (every buy pays)');
      if (x >= 40 && x < 70) put('finalOffer_tipik', mode, b, 'a typical Final Offer buy (near the median)');
      if (x >= 500 && x < 5000) put('finalOffer_buyuk', mode, b, 'a big Final Offer buy, tag x' + f.value0);
    }
    if (f.kind === 'iou' && (mode === 'iou' || mode === 'mystery')) {
      if (f.iouPaid === 0) put('iou_hicOdenmedi', mode, b, 'I.O.U. Spins where no spin won through the loupe: the whole ledger (x' + f.unpaid + ') stays unpaid');
      if (f.unpaid > 0 && f.iouPaid > 0) put('iou_kalanBorc', mode, b, 'I.O.U. Spins that end with x' + f.unpaid + ' still in the ledger (shown, not paid)');
      if (f.retriggers) put('iou_ekSpin', mode, b, 'retrigger: +4 spins inside I.O.U. Spins');
      keepBest('iou_enBuyukDefter', mode, b, f.maxMult, 'the largest ledger paid in I.O.U. Spins (multiplier = value + ledger)');
      if (x >= 20 && x < 50) put('iou_tipik', mode, b, 'a typical I.O.U. Spins round');
    }
    if (f.kind === 'tag' && (mode === 'tag' || mode === 'mystery')) {
      if (f.sameCellTag) put('tag_ayniHucre', mode, b, 'Tag Sale: the loupe lands on a tagged cell and the tags add up');
      if (f.retriggers) put('tag_ekSpin', mode, b, 'retrigger: +4 spins inside Tag Sale');
      keepBest('tag_enBuyukEtiketToplami', mode, b, f.maxMult, 'the largest tag sum on a winning line in Tag Sale');
      if (x >= 80 && x < 150) put('tag_tipik', mode, b, 'a typical Tag Sale round');
    }
    if (f.kind === 'paid') {
      keepBest('paid_enBuyukDefter', mode, b, f.paidLedger, 'Paid in Full with the largest final ledger');
      if (x >= 200 && x < 500) put('paid_tipik', mode, b, 'a typical Paid in Full round');
      if (f.retriggers) put('paid_ekSpin', mode, b, 'retrigger: +4 spins inside Paid in Full');
    }
    keepBest('enUzunBonus', mode, b, f.spins, 'the bonus with the most free spins');
    if (f.kind !== 'none') { if (x >= 20 && x < 50) put('buyukKazanc_20x_bonus', mode, b, '>= 20x from a bonus (' + f.kind + ')'); if (x >= 50 && x < 150) put('buyukKazanc_50x_bonus', mode, b, '>= 50x from a bonus (' + f.kind + ')'); if (x >= 150 && x < 1000) put('buyukKazanc_150x_bonus', mode, b, '>= 150x from a bonus (' + f.kind + ')'); }
  }
}
for (const k in best) { const v = best[k]; if (v.score > 0 || k === 'finalOffer_enDusuk') out[k] = { mode: v.mode, id: v.b.id, payoutMultiplier: v.b.payoutMultiplier, x: v.b.payoutMultiplier / 100, note: v.note + (k === 'finalOffer_enDusuk' ? '' : ' (' + v.score + ')') }; }
const sorted = Object.fromEntries(Object.keys(out).sort().map(k => [k, out[k]]));
const doc = { game: 'Eye Owe You', note: 'ids are taken from the published lookup tables; replay with engine.playRound(mode, id)', engineSha256: require('crypto').createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'engine.js'))).digest('hex'), examples: sorted };
fs.writeFileSync(path.join(ROOT, 'math', 'ornek-turlar.json'), JSON.stringify(doc, null, 1));
console.log(Object.keys(sorted).length + ' examples written to math/ornek-turlar.json');
const need = ['sifirKazanc', 'kucukKazanc', 'kurusAlti', 'buyukKazanc_20x', 'buyukKazanc_50x', 'buyukKazanc_150x', 'base_tetik_iou', 'base_tetik_tag', 'base_tetik_paid', 'mystery_iou', 'mystery_tag', 'mystery_paid', 'base_maksKazanc', 'offer_maksKazanc', 'iou_maksKazanc', 'tag_maksKazanc', 'mystery_maksKazanc', 'finalOffer_enDusuk', 'finalOffer_tipik', 'enCokHat_base', 'enUzunBonus'];
const missing = need.filter(k => !sorted[k]);
if (missing.length) { console.log('MISSING: ' + missing.join(', ')); process.exitCode = 1; }
