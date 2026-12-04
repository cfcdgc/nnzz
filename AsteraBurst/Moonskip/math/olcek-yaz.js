// Runs olc.js and multiplies OLCEK in engine.js by the suggested factors: node math/olcek-yaz.js [n0]
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const out = execFileSync('node', [path.join(__dirname, 'olc.js'), process.argv[2] || '40000'], { encoding: 'utf8' }); process.stdout.write(out);
const f = path.join(__dirname, '..', 'engine.js'); let s = fs.readFileSync(f, 'utf8');
const m = s.match(/const OLCEK = (\{[^}]*\});/); const O = Function('return ' + m[1])();
for (const line of out.split('\n')) { const r = line.match(/^(\w+)\s+olcek\* ([\d.]+)/); if (r) O[r[1]] = +(O[r[1]] * +r[2]).toFixed(4); }
s = s.replace(m[0], 'const OLCEK = ' + JSON.stringify(O).replace(/"/g, '').replace(/,/g, ', ').replace(/:/g, ': ') + ';');
fs.writeFileSync(f, s); console.log('OLCEK ->', JSON.stringify(O));
