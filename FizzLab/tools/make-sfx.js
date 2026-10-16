#!/usr/bin/env node
/* Generates the game's sound effects with the ElevenLabs sound-generation API from tools/sfx-prompts.json.
   Usage:  ELEVENLABS_API_KEY=... node tools/make-sfx.js [--force] [name ...]
   The key is read from the environment only; it is never written to a file. Existing files are kept
   unless --force. Output: game/assets/sfx/<name>.mp3                                                    */
'use strict';
const fs = require('fs'), path = require('path');
const key = process.env.ELEVENLABS_API_KEY;
if (!key) { console.error('Set ELEVENLABS_API_KEY'); process.exit(1); }
const args = process.argv.slice(2), force = args.includes('--force'), only = args.filter(a => !a.startsWith('--'));
const prompts = JSON.parse(fs.readFileSync(path.join(__dirname, 'sfx-prompts.json'), 'utf8'));
const out = path.join(__dirname, '..', 'game', 'assets', 'sfx');
fs.mkdirSync(out, { recursive: true });
(async () => {
  for (const [name, p] of Object.entries(prompts)) {
    if (only.length && !only.includes(name)) continue;
    const file = path.join(out, name + '.mp3');
    if (!force && fs.existsSync(file)) { console.log('keep', name); continue; }
    const r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
      method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: p.t, duration_seconds: p.s, prompt_influence: 0.5 }),
    });
    if (!r.ok) { console.error('FAIL', name, r.status, (await r.text()).slice(0, 200)); continue; }
    const buf = Buffer.from(await r.arrayBuffer());
    fs.writeFileSync(file, buf);
    console.log('made', name, Math.round(buf.length / 1024) + 'KB');
  }
})();
