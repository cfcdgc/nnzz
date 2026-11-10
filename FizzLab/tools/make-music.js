#!/usr/bin/env node
/* Generates the game's two music tracks with the ElevenLabs music API.
   Usage:  ELEVENLABS_API_KEY=... node tools/make-music.js --out <raw dir> [base] [bonus]
   The key is read from the environment only. Raw files go to --out; art/audio/loop_music.py then makes them loop. */
'use strict';
const fs = require('fs'), path = require('path');
const key = process.env.ELEVENLABS_API_KEY;
if (!key) { console.error('Set ELEVENLABS_API_KEY'); process.exit(1); }
const args = process.argv.slice(2), oi = args.indexOf('--out');
const out = path.resolve(oi >= 0 ? args[oi + 1] : 'music-raw');
const only = args.filter((a, i) => !a.startsWith('--') && i !== oi + 1);
const TRACKS = {
  base: { ms: 120000, prompt: 'Instrumental background music for a cheerful cartoon slot game set in a magical candy laboratory. Playful, bouncy and curious: pizzicato strings, marimba, glockenspiel, soft clarinet, light upright bass and gentle brushed percussion, bubbly synth plucks. Medium tempo around 108 BPM, major key, catchy but relaxed melody that can repeat for a long time without tiring. Even energy from start to finish, no intro build-up, no big ending, no vocals.' },
  bonus: { ms: 120000, prompt: 'Instrumental high-energy music for the free spins bonus round of a cartoon magical laboratory slot game. Exciting, driving and triumphant: fast staccato strings, punchy brass stabs, energetic drums and percussion, bright bells and sparkling arpeggiated synths, a feeling of rising stakes and big wins. Fast tempo around 132 BPM, major key with a heroic melody. Even high energy from start to finish, no slow intro, no fade out, no vocals.' },
};
fs.mkdirSync(out, { recursive: true });
(async () => {
  for (const [name, t] of Object.entries(TRACKS)) {
    if (only.length && !only.includes(name)) continue;
    const r = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', {
      method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: t.prompt, music_length_ms: t.ms, force_instrumental: true }),
    });
    if (!r.ok) { console.error('FAIL', name, r.status, (await r.text()).slice(0, 300)); continue; }
    const buf = Buffer.from(await r.arrayBuffer());
    fs.writeFileSync(path.join(out, 'music_' + name + '.mp3'), buf);
    console.log('made', name, Math.round(buf.length / 1024) + 'KB');
  }
})();
