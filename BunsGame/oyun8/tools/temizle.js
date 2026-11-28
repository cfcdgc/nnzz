#!/usr/bin/env node
/* What test runs left behind: this game's temp folders (qa/tmp-<pid> of runs that are gone) are removed, then the kit's
   machine-wide report runs (test browsers, local servers, the test queue):  node tools/temizle.js [--kapat] [--sunucular <hours>]
   Nothing but orphans is ever closed; never close a browser by name.                                                 */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { QA, KITS } = require('./ortak.js');
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
let n = 0; try { for (const d of fs.readdirSync(QA)) { const m = d.match(/^tmp-(\d+)$/); if (m && !alive(+m[1])) { fs.rmSync(path.join(QA, d), { recursive: true, force: true }); n++; } } } catch (e) {}
console.log('qa/tmp-*: ' + n + ' folder(s) of finished runs removed');
process.exit(spawnSync(process.execPath, [path.join(KITS, 'tools', 'temizle.js')].concat(process.argv.slice(2)), { stdio: 'inherit' }).status || 0);
