/* AsteraWorks RGS layer — launch parameters
   Reads the query string Engine opens the game with and decides how the game runs:
     preview  no sessionID / rgs_url: local mock RGS (play.bat, development)
     live     sessionID + rgs_url: real wallet calls
     replay   replay=true: one recorded round, no wallet calls
     invalid  something required is missing or malformed (the game shows an error, never plays)
   Classic script (works from file://), also loadable with require() for tests.            */
(function (root) {
  'use strict';

  const LANGS = ['ar', 'da', 'de', 'en', 'es', 'fi', 'fr', 'hi', 'id', 'ja', 'ko', 'pl', 'pt', 'ru', 'tr', 'vi', 'zh'];
  const DEVICES = ['desktop', 'mobile', 'tablet'];
  const LOOPBACK = ['localhost', '127.0.0.1', '[::1]'];

  // rgs_url is a bare host ("rgs2.engine.io"); requests go to https://<host>/...
  // A scheme is tolerated. Plain http is only allowed for a loopback host (local mock RGS).
  function rgsBase(raw) {
    const value = String(raw || '').trim();
    if (!value) throw new Error('Missing rgs_url.');
    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value);
    let url;
    try { url = new URL(hasScheme ? value : 'https://' + value); } catch (e) { throw new Error('Invalid rgs_url.'); }
    const loopback = LOOPBACK.includes(url.hostname);
    if (!hasScheme && loopback) url = new URL('http://' + value);
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) throw new Error('rgs_url must use HTTPS.');
    if (url.username || url.password || url.search || url.hash || (url.pathname && url.pathname !== '/')) throw new Error('Invalid rgs_url.');
    return url.origin;
  }

  function parse(search) {
    const q = new URLSearchParams(search || '');
    const lang = (q.get('lang') || '').toLowerCase().split(/[-_]/)[0];
    const device = (q.get('device') || '').toLowerCase();
    const currency = (q.get('currency') || '').toUpperCase();
    const common = {
      lang: LANGS.includes(lang) ? lang : 'en',
      requestedLang: q.get('lang') || '',
      device: DEVICES.includes(device) ? device : 'desktop',
      social: q.get('social') === 'true',
      demo: q.get('demo') === 'true',
      currency: /^[A-Z]{3,4}$/.test(currency) ? currency : null,
    };
    const replay = q.get('replay') === 'true';
    const need = k => { const v = q.get(k); if (!v) throw new Error('Missing launch parameter: ' + k + '.'); return v; };
    try {
      if (replay) {
        const amount = q.get('amount');
        return Object.assign(common, {
          kind: 'replay',
          rgsBase: rgsBase(need('rgs_url')),
          game: need('game'), version: need('version'), mode: need('mode'), event: need('event'),
          // optional: an invalid amount must not break the replay, it is just ignored
          amount: amount !== null && /^\d{1,16}$/.test(amount) && Number.isSafeInteger(+amount) && +amount > 0 ? +amount : null,
        });
      }
      if (!q.has('sessionID') && !q.has('rgs_url')) return Object.assign(common, { kind: 'preview' });
      return Object.assign(common, { kind: 'live', rgsBase: rgsBase(need('rgs_url')), sessionID: need('sessionID') });
    } catch (e) {
      return Object.assign(common, { kind: 'invalid', replay, message: e.message });
    }
  }

  const API = { parse, rgsBase, LANGS, DEVICES };
  const AW = root.AW || (root.AW = {});
  AW.launch = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
