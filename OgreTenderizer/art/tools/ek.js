// extra items for the montage stills: a sample board on the grid and the scale beside the rail (rail-group px)
const L = require('../out/layout.json'), G = L.frame.grid, C = 88, SC = L.scale;
const B = [['L5', 'H4', 'L2', 'H2', 'L1'], ['H1', 'L3', 'W', 'L2', 'S'], ['L2', 'H3', 'L5', 'H4', 'L4'], ['S', 'L1', 'H1', 'L3', 'H2'], ['L4', 'W', 'L2', 'H3', 'L1'], ['H3', 'L5', 'H2', 'L1', 'S']];
const out = [];
B.forEach((col, c) => col.forEach((id, r) => out.push({ name: id, tex: 'sym/' + id, size: [C, C], pivot: [0.5, 0.5], x: G[0] + C * c + C / 2, y: G[1] + C * r + C / 2, rot: 0, z: 1 })));
const S = require('../../game/sahne-yer.json').scale;
for (const k of ['hanger', 'plate', 'dial', 'pan']) out.push({ name: k, tex: 'scale/' + k, size: SC[k].size, pivot: [0.5, 0.5], x: S[k][0], y: S[k][1], rot: 0, z: 3.6 });
out.push({ name: 'needle', tex: 'scale/needle', size: [SC.needle.size[0] * S.needleLen / SC.needle.size[1], S.needleLen], pivot: [0.5, 0.92], x: S.hub[0], y: S.hub[1], rot: +(process.env.IBRE || -100), z: 3.7 });
out.push({ name: 'lv', tex: 'scale/lv_heavy', size: [92, 92 * 46 / SC.lv_heavy[0]], pivot: [0.5, 0.5], x: S.plate[0], y: S.plate[1], rot: 0, z: 3.8 });
out.push({ name: 'logo', tex: 'logo/logo', size: [260, 260 * L.logo[1] / L.logo[0]], pivot: [0, 0], x: 40, y: 10, rot: 0, z: 9 });
process.stdout.write(JSON.stringify(out));
