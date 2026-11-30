#!/usr/bin/env node
/* Writes every animation definition of Bonelegs:  node game/anim/tools/uret.js [semboller|kulube|fener|diger]
   semboller/<id>.json, maskot*.json, fener.json, havan.json, atli.json. Then run the audit (see OKU.md). */
'use strict';
const { write } = require('./lib.js');
const what = process.argv[2] || 'all', out = [];
if (what === 'all' || what === 'semboller') { const D = require('./semboller.js'); for (const id of Object.keys(D)) out.push(['semboller/' + id + '.json', write('semboller/' + id + '.json', D[id])]); }
if (what === 'all' || what === 'kulube') { const D = require('./kulube.js'); for (const f of Object.keys(D)) out.push([f, write(f, D[f])]); }
if (what === 'all' || what === 'fener') { const D = require('./fener.js'); for (const f of Object.keys(D)) out.push([f, write(f, D[f])]); }
if (what === 'all' || what === 'diger') { const D = require('./diger.js'); for (const f of Object.keys(D)) out.push([f, write(f, D[f])]); }
console.log(out.map(o => o[0] + ' ' + (o[1] / 1024).toFixed(1) + ' KB').join('\n'));
