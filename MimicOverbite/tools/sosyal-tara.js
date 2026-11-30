/* sosyal-tara.js — social mode (stake.us) text scan, used by tools/checks.js `social` (30 Nov 2026, Engine Support issue).
   Every text the player can meet in social mode must use the approved words (orkestra/ORTAK-30kasim.md §3): interface labels,
   buttons, the buy menu, confirm dialogs, the rules page, cards, replay, settings, image alt texts, and the game's own texts.
     LISTE        the restricted phrases (Stake's list + what a reviewer flagged: cost/costs + plain inflections), whole words
     bul(text)    -> the phrases found in a text (markup and {placeholders} left out), lower case
     TOPLA        browser expression -> [[where, text, visible]] for every text node and every aria-label/title/alt/placeholder
     OYUN_METIN   browser expression -> [[where, text]]: the game object's texts as the shell shows them in social mode
                  (field X -> XSocial when there is one; kurallar.social.{how,pay,feat} over kurallar.{how,pay,feat})       */
'use strict';
const LISTE = [
  'at the cost of', "be awarded to player's accounts", 'bet', 'bet/s', 'betting', 'bets', 'bonus buy', 'bought', 'buy', 'buy bonus',
  'cash', 'cost of', 'credit', 'currency', 'deposit', 'fund', 'gamble', 'money', 'paid', 'paid out', 'pay', 'pay out', 'payer', 'pays',
  'pays out', 'place your bets', 'purchase', 'rebet', 'stake', 'total bet', 'wager', 'withdraw', 'win feature',
  // flagged by a reviewer / inflections of the listed words
  'cost', 'costs', 'pay table', 'paytable', 'paytables', 'buys', 'buying', 'purchases', 'purchased', 'purchasing', 'credits', 'credited',
  'funds', 'funded', 'funding', 'gambling', 'gambles', 'wagers', 'wagering', 'wagered', 'deposits', 'withdrawal', 'withdrawals', 'paying',
  'payers', 'payout', 'payouts', 'stakes', 'cashout', 'currencies', 'rebets',
];
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]").replace(/ /g, '\\s+');
const RX = new RegExp('(?<![A-Za-z])(' + LISTE.slice().sort((a, b) => b.length - a.length).map(esc).join('|') + ')(?![A-Za-z])', 'gi');
function bul(text) {
  return [...String(text == null ? '' : text).replace(/<[^>]+>/g, ' ').replace(/\{\w+\}/g, ' ').replace(/&nbsp;/g, ' ').matchAll(RX)]
    .map(m => m[1].toLowerCase().replace(/\s+/g, ' ').replace(/’/g, "'"));
}
// [[where, phrase, text]] for every hit of a list of [where, text, ...]
const tara = rows => { const out = []; for (const [w, t] of rows) for (const h of bul(t)) out.push([w, h, String(t).slice(0, 140)]); return out; };

const TOPLA = `(() => { const out = [], seen = new Set();
  const vis = el => { try { return !!(el && el.checkVisibility && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })); } catch (e) { return false; } };
  const yer = el => { const u = el && el.closest && el.closest('[data-ui]'); return u ? u.getAttribute('data-ui') : (el ? el.tagName : '?'); };
  const yaz = (w, t, v) => { t = String(t || '').replace(/\\s+/g, ' ').trim(); if (!t) return; const k = w + '|' + t; if (seen.has(k)) return; seen.add(k); out.push([w, t, v]); };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) { const el = n.parentElement; if (!el || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName)) continue; yaz(yer(el), n.nodeValue, vis(el)); }
  for (const el of document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')) for (const a of ['aria-label', 'title', 'alt', 'placeholder']) if (el.hasAttribute(a)) yaz(yer(el) + '@' + a, el.getAttribute(a), vis(el));
  yaz('document.title', document.title, true);
  return out; })()`;

const OYUN_METIN = `(() => { const o = Kabuk.son && Kabuk.son.oyun, out = [];
  const ATLA = /^(gorsel|kart|amblem|logo|id|tur|mod|accent|accentInk|marka|surum|motor|paket|esikler|oynaklik|rtp|maks|semboller|odemeler|tip|bos|ust|onizlemeBahisleri)$/;
  const gez = (v, yol, ana) => {
    if (typeof v === 'string') { out.push([yol, v]); return; }
    if (typeof v === 'function' && /\\.kurallar$/.test(yol)) { try { v = v({ social: true, dil: 'en' }); } catch (e) { out.push([yol, 'ERROR ' + e]); return; } }
    if (typeof v !== 'object' || v === null || typeof v === 'function') return;
    if (Array.isArray(v)) { v.forEach((x, i) => gez(x, yol + '[' + i + ']')); return; }
    let src = v;
    if (v.social && typeof v.social === 'object' && !Array.isArray(v.social) && (v.how || v.feat)) src = Object.assign({}, v, v.social);   // kurallar
    for (const k of Object.keys(src)) {
      if (/Social$/.test(k) || k === 'social' || ATLA.test(k) || (k === 'metin' && yol === 'oyun')) continue;
      const val = (typeof src[k + 'Social'] === 'string' && src[k + 'Social']) || src[k];
      gez(val, yol + '.' + k);
    }
  };
  if (!o) return [['oyun', 'NO GAME OBJECT']];
  gez(o, 'oyun');
  if (o.metin && o.metin.social) for (const k of Object.keys(o.metin.en || {})) out.push(['oyun.metin.' + k, o.metin.social[k] !== undefined ? o.metin.social[k] : o.metin.en[k]]);
  return out; })()`;

module.exports = { LISTE, RX, bul, tara, TOPLA, OYUN_METIN };
