// Art-wave batch runner (1 Dec 2026): node dalga.mjs <job> [job ...]  (runs up to 4 gen.mjs calls at once, CAP=2.5).
import { spawn } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const H = path.dirname(fileURLToPath(import.meta.url)), R = f => path.join(H, 'refs', f), P = n => path.join(H, 'prompts', 'sanat', n + '.txt');
const M = 'gpt-image-2.6-sunburst', T = 'background=transparent';
const KAPAK = path.join(H, '..', '..', 'store', 'kapak-taslak.png');
const J = {
  s_rim:        ['rim',        'size=1536x1536', T, 'refs=' + R('ref_board.png')],
  s_stand:      ['stand',      'size=1536x1024', T, 'refs=' + R('ref_board.png')],
  s_tex:        ['tex',        'size=1536x1024', T, 'refs=' + R('ref_board.png')],
  s_plates:     ['plates',     'size=1536x1024', T, 'refs=' + R('ref_board.png')],
  s_digits:     ['digits',     'size=1536x1024', T, 'refs=' + R('ref_logo.png')],
  s_knives:     ['knives',     'size=1536x1024', T, 'refs=' + [R('ref_board.png'), path.join(H, '..', 'nesne', 'knife.png')].join(',')],
  s_asst_rig:   ['asst_rig',   'size=1536x1536', T, 'refs=' + [R('ref_assistant_body.png'), R('ref_assistant_heads.png')].join(',')],
  s_asst_heads: ['asst_heads', 'size=1536x1024', T, 'refs=' + R('ref_assistant_heads.png')],
  s_thr_rig:    ['thr_rig',    'size=1536x1536', T, 'refs=' + [R('ref_thrower.png'), R('ref_thrower_throw.png')].join(',')],
  s_thr_heads:  ['thr_heads',  'size=1536x1024', T, 'refs=' + R('ref_thrower.png')],
  s_bg16:       ['bg16',       'size=2048x1152', 'refs=' + R('ref_board.png')],
  s_bg9:        ['bg9',        'size=1152x2048', 'refs=' + R('ref_board.png')],
  s_lights:     ['lights',     'size=1536x1024', 'background=opaque'],
  s_crowd:      ['crowd',      'size=1536x1024', T, 'refs=' + R('ref_board.png')],
  s_fx:         ['fx',         'size=1536x1024', 'background=opaque'],
  s_logo:       ['logo',       'size=1536x1024', T, 'refs=' + R('ref_logo.png')],
  s_emblems:    ['emblems',    'size=1536x640',  T, 'refs=' + R('ref_board.png')],
  s_cards:      ['cards',      'size=1536x1152', T, 'refs=' + R('ref_full.png')],
  s_card_death: ['card_death', 'size=1024x768', 'refs=' + R('ref_full.png')],
  s_panels:     ['panels',     'size=1536x1024', T, 'refs=' + R('ref_full.png')],
  s_store_bg16: ['store_bg16', 'size=1536x864',  'refs=' + R('ref_board.png')],
  s_store_bg34: ['store_bg34', 'size=1152x1536', 'refs=' + R('ref_board.png')],
  s_fg34:       ['fg34',       'size=1152x1536', T, 'refs=' + KAPAK],
  s_fg16:       ['fg16',       'size=1536x864',  T, 'refs=' + KAPAK],
};
const jobs = process.argv.slice(2).map(a => { const [n, ver] = a.split(':'); return { n, out: n + (ver ? '_' + ver : '') }; });
let i = 0;
async function run({ n, out }) {
  const [p, ...kv] = J[n];
  const args = [path.join(H, 'gen.mjs'), out, M, P(p), 'quality=high', 'format=png', ...kv];
  await new Promise(res => { const c = spawn('node', args, { env: { ...process.env, CAP: '2.5' }, stdio: 'inherit' }); c.on('exit', res); });
}
await Promise.all(Array.from({ length: 4 }, async () => { while (i < jobs.length) await run(jobs[i++]); }));
