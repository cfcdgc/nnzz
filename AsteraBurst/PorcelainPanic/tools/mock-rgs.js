#!/usr/bin/env node
/* Local stand-in for the Engine RGS serving this game (the kit's mock: kits/ui-core/tools/mock-rgs.js) with this game's
   engine; rounds are drawn from game/demo-pack.js (the ids sampled out of the published lookup tables).
     node tools/mock-rgs.js [--port 8680]
   Test switches: POST /mock/config { force: { base: <id> }, balance, currency, failPlay ... }, /mock/reset, GET /mock/state
   (the full list is at the top of the kit's file). Close it when you are done (machine rule).                        */
'use strict';
const { mockBaslat, AYAR, args } = require('./ortak.js');
const A = args();
mockBaslat({ port: +(A.port || AYAR.port) }).then(m => {
  const b = 'http://127.0.0.1:' + m.port + '/index.html';
  console.log('Mock RGS + game on port ' + m.port + (m.paket ? '' : '  (no demo pack: run node math/run.js)'));
  console.log('  live:    ' + b + '?sessionID=demo&rgs_url=127.0.0.1:' + m.port + '&currency=USD&lang=en');
  console.log('  preview: ' + b + '      (no session: the local engine and the demo pack)');
  console.log('  replay:  ' + b + '?replay=true&game=' + AYAR.slug + '&version=1&mode=base&event=1&rgs_url=127.0.0.1:' + m.port + '&amount=1000000');
  if (AYAR.ikinciMarka) console.log('  second brand (template only): add &marka=' + AYAR.ikinciMarka);
}).catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
