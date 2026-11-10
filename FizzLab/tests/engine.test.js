'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../engine.js');

test('browser and build use the identical engine', () => {
  assert.equal(fs.readFileSync(path.join(__dirname, '../engine.js'), 'utf8'), fs.readFileSync(path.join(__dirname, '../game/engine.js'), 'utf8'));
});

test('stage goals rise and Hidden Lab has its own mechanic', () => {
  assert.equal(E.STAGE_THRESHOLDS[0], 0);
  const costs = E.STAGE_THRESHOLDS.slice(1).map((n, i) => n - E.STAGE_THRESHOLDS[i]);
  assert.ok(costs[0] > 30);
  assert.ok(costs.every((n, i) => i === 0 || n > costs[i - 1]));
  assert.ok(E.STAGE_SPINS.slice(1).every(n => Number.isInteger(n) && n >= 2));
  assert.ok(E.FS.hidden.stage >= E.FS.super.stage);
  assert.ok(E.FS.hidden.meterX > 1);
  assert.equal(E.FS.hidden.persistent, true);
  assert.equal(E.FS.super.persistent, undefined);
  assert.deepEqual(E.STORM.orbs, [6, 10, 15, 25]);
});

test('rounds conserve stage progress, spin awards and the Hidden Lab multiplier', () => {
  let hiddenWins = 0, upgrades = 0, unchangedBonuses = 0;
  for (const mode of Object.keys(E.MODES)) for (let id = 1; id <= 450; id++) {
    const b = E.playRound(mode, id);
    assert.ok(Number.isSafeInteger(b.payoutMultiplier) && b.payoutMultiplier >= 0 && b.payoutMultiplier <= E.WINCAP);
    assert.equal(b.events.at(-1).type, 'finalWin');
    assert.equal(b.events.at(-1).win, b.payoutMultiplier);
    let kind = null, stage = 0, meter = 0, left = 0, labMult = 0, upgraded = false;
    for (const e of b.events) {
      if (e.type === 'fsTrigger') {
        kind = e.kind; stage = e.stage; meter = e.meter; left = e.spins; labMult = 0;
        assert.equal(meter, E.STAGE_THRESHOLDS[stage]);
        assert.equal(left, E.FS[kind].spins);
      }
      if (e.type === 'fsSpin') { left--; assert.equal(e.left, left); assert.ok(left >= 0); }
      if (e.type === 'meter') {
        assert.ok(kind); assert.equal(e.value, meter + e.added); meter = e.value;
        assert.ok(meter <= E.STAGE_THRESHOLDS[4]);
      }
      if (e.type === 'stageUp') {
        upgrades++; upgraded = true; stage++;
        assert.equal(e.stage, stage); assert.ok(meter >= E.STAGE_THRESHOLDS[stage]);
        assert.equal(e.addSpins, E.STAGE_SPINS[stage]); left += e.addSpins;
        assert.deepEqual(e.orbs, E.ORBS[stage]);
        assert.equal(e.removed, stage <= 3 ? E.REG[stage - 1] : null);
      }
      if (e.type === 'retrigger') left += e.add;
      if (e.type === 'labStore') { assert.equal(kind, 'hidden'); assert.ok(stage < 4); assert.equal(e.total, labMult + e.add); labMult = e.total; }
      if (e.type === 'orbs') {
        const add = e.orbs.reduce((a, o) => a + o[2], 0);
        if (e.carry !== undefined) {
          // Hidden Lab top stage: the stored multiplier never resets and grows by every orb
          hiddenWins++; assert.equal(kind, 'hidden'); assert.equal(stage, 4); assert.equal(e.carry, labMult); assert.equal(e.sum, labMult + add); labMult = e.sum;
        } else assert.equal(e.sum, add);
      }
      if (e.type === 'fsEnd') {
        assert.equal(e.stage, stage);
        if (!b.events.some(x => x.type === 'wincap')) assert.equal(left, 0);
        if (!upgraded) unchangedBonuses++;
      }
    }
  }
  assert.ok(hiddenWins > 0 && upgrades > 0 && unchangedBonuses > 0);
});

test('replay events remain deterministic in every paid mode', () => {
  for (const mode of Object.keys(E.MODES)) for (const id of [1, 14, 52, 19586, E.FORCED_ID + 10]) {
    assert.deepEqual(E.playRound(mode, id), E.playRound(mode, id));
  }
});
