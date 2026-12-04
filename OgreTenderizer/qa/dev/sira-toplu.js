// Holds the one machine test slot (same file protocol as kits/tools/cdp.js) and runs the given commands one after another inside it
// with CDP_SLOTS=0, so there is still only one test browser on the machine at a time, and other agents wait for the whole batch.
// node sira.js <jobs.json>   jobs: [{ cwd, args: [...], out, env? }]
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { GUARD, alive } = require('C:/Users/cifci/Desktop/fizzlab/studio-kit/kits/tools/cdp.js');
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), N = +(process.env.SIRA_SLOTS || 2);
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
fs.mkdirSync(GUARD, { recursive: true });
let f = null;                                            // any free slot of the machine's queue (the chef runs 1 or 2 slots)
for (let t0 = Date.now(); !f; sleep(300)) {
  for (let i = 0; i < N && !f; i++) { const g = path.join(GUARD, 'slot' + i);
    try { fs.writeFileSync(g, String(process.pid), { flag: 'wx' }); f = g; break; } catch (e) {}
    let o = 0; try { o = +fs.readFileSync(g, 'utf8'); } catch (e) {}
    if (o && !alive(o)) { try { fs.unlinkSync(g); } catch (e) {} } }
  if (!f && Date.now() - t0 > 3 * 3600e3) { console.log('no slot'); process.exit(2); }
}
console.log('slot ' + path.basename(f));
const keep = setInterval(() => {}, 1 << 30);
try {
  for (const j of jobs) {
    const t = Date.now(); const r = spawnSync(process.execPath, j.args, { cwd: j.cwd, env: Object.assign({}, process.env, { CDP_SLOTS: '0' }, j.env || {}), encoding: 'utf8', maxBuffer: 1 << 28 });
    fs.writeFileSync(j.out, (r.stdout || '') + (r.stderr || ''));
    console.log('done ' + path.basename(j.out) + ' exit ' + r.status + ' ' + Math.round((Date.now() - t) / 1000) + 's');
  }
} finally { try { if (+fs.readFileSync(f, 'utf8') === process.pid) fs.unlinkSync(f); } catch (e) {} clearInterval(keep); }
