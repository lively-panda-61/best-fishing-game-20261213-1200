// Logic tests for Lantern Tide: species table, economy, tension fight model,
// spot/time weighting and the cast state machine. Pure modules only — no DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SPECIES, speciesById, RARITY_TIERS } from '../game/src/species-data.js';
import { catchValue, shopCatalog, canAfford, applyPurchase, startingWallet } from '../game/src/economy.js';
import { createFight, stepFight, TENSION_BREAK, tensionZone } from '../game/src/tension-model.js';
import { SPOTS, DAY_PHASES, weightedSpeciesPool, pickSpecies, phaseForClock } from '../game/src/spot-and-time.js';
import { createSession, recordCatch, daySummary, advanceClock } from '../game/src/game-state.js';

test('species table is rich and every entry is complete', () => {
  assert.ok(SPECIES.length >= 12, 'at least a dozen species');
  const ids = new Set();
  for (const s of SPECIES) {
    assert.ok(!ids.has(s.id), `duplicate id ${s.id}`);
    ids.add(s.id);
    assert.ok(s.name.length > 2);
    assert.ok(RARITY_TIERS.includes(s.rarity));
    assert.ok(s.minKg > 0 && s.maxKg > s.minKg, `${s.id} weight range`);
    assert.ok(s.coinsPerKg > 0);
    assert.ok(s.strength >= 1 && s.strength <= 10);
    assert.ok(Array.isArray(s.spots) && s.spots.length >= 1);
    assert.ok(Array.isArray(s.phases) && s.phases.length >= 1);
    assert.ok(s.body && s.fin && s.pattern, `${s.id} has colours for its art`);
  }
  assert.equal(speciesById(SPECIES[0].id), SPECIES[0]);
  assert.equal(speciesById('no-such-fish'), null);
});

test('rarity ladder exists from common to legendary', () => {
  for (const tier of RARITY_TIERS) {
    assert.ok(SPECIES.some((s) => s.rarity === tier), `some ${tier} fish`);
  }
});

test('catch value scales with weight and rarity', () => {
  const common = SPECIES.find((s) => s.rarity === 'common');
  const rare = SPECIES.find((s) => s.rarity === 'rare');
  assert.ok(catchValue(common, 2) > catchValue(common, 1));
  assert.ok(catchValue(rare, 1) > catchValue(common, 1));
  assert.ok(Number.isInteger(catchValue(common, 1.37)));
  assert.ok(catchValue(common, 0.01) >= 1, 'even a tiddler is worth a coin');
});

test('shop catalog has rod, line and bait upgrades with rising prices', () => {
  const catalog = shopCatalog();
  for (const kind of ['rod', 'line', 'bait']) {
    const items = catalog.filter((i) => i.kind === kind);
    assert.ok(items.length >= 3, `${kind} tiers`);
    for (let i = 1; i < items.length; i++) {
      assert.ok(items[i].price > items[i - 1].price, `${kind} prices rise`);
      assert.ok(items[i].power > items[i - 1].power, `${kind} power rises`);
    }
  }
});

test('purchase checks funds, deducts coins and equips the gear', () => {
  const wallet = startingWallet();
  const rod = shopCatalog().find((i) => i.id === 'rod-willow');
  assert.equal(canAfford(wallet, rod), wallet.coins >= rod.price);
  const rich = { coins: 9999, gear: { rod: 'rod-bamboo', line: 'line-twine', bait: 'bait-worm' } };
  const after = applyPurchase(rich, rod);
  assert.equal(after.coins, 9999 - rod.price);
  assert.equal(after.gear.rod, 'rod-willow');
  assert.equal(rich.gear.rod, 'rod-bamboo', 'original wallet untouched');
  const broke = { coins: 1, gear: { rod: 'rod-bamboo', line: 'line-twine', bait: 'bait-worm' } };
  assert.equal(applyPurchase(broke, rod), null, 'cannot buy what you cannot afford');
});

test('reeling against a running fish raises tension toward the break point', () => {
  const fight = createFight({ strength: 6, distance: 30, linePower: 1 });
  let state = fight;
  for (let i = 0; i < 600 && state.outcome === 'fighting'; i++) {
    state = stepFight(state, { reeling: true, fishRunning: true }, 1 / 60);
  }
  assert.equal(state.outcome, 'snapped', 'holding reel through a run snaps the line');
  assert.ok(state.tension >= TENSION_BREAK - 0.001 || state.outcome === 'snapped');
});

test('easing off during runs and reeling in lulls lands the fish', () => {
  let state = createFight({ strength: 4, distance: 18, linePower: 2 });
  for (let i = 0; i < 60 * 60 && state.outcome === 'fighting'; i++) {
    const running = Math.floor(i / 90) % 2 === 0;
    state = stepFight(state, { reeling: !running, fishRunning: running }, 1 / 60);
  }
  assert.equal(state.outcome, 'landed');
  assert.ok(state.distance <= 0);
});

test('tension zone labels read slack, safe, danger', () => {
  assert.equal(tensionZone(0.05), 'slack');
  assert.equal(tensionZone(0.5), 'safe');
  assert.equal(tensionZone(0.92), 'danger');
});

test('spots and phases shape which species can bite', () => {
  assert.ok(SPOTS.length >= 3);
  assert.deepEqual(DAY_PHASES.map((p) => p.id), ['dawn', 'day', 'dusk', 'night']);
  const nightPool = weightedSpeciesPool('moon-reef', 'night', 1);
  assert.ok(nightPool.length >= 3);
  assert.ok(nightPool.every((e) => e.weight > 0));
  // A species that never visits a spot is absent from that pool.
  const outsider = SPECIES.find((s) => !s.spots.includes('reed-shallows'));
  const reedPool = weightedSpeciesPool('reed-shallows', 'day', 1);
  assert.ok(!reedPool.some((e) => e.species.id === outsider.id));
});

test('better bait shifts the pool toward rarer fish', () => {
  const plain = weightedSpeciesPool('lantern-pier', 'dusk', 1);
  const fancy = weightedSpeciesPool('lantern-pier', 'dusk', 4);
  const share = (pool) => {
    const total = pool.reduce((a, e) => a + e.weight, 0);
    const rare = pool.filter((e) => e.species.rarity !== 'common')
      .reduce((a, e) => a + e.weight, 0);
    return rare / total;
  };
  assert.ok(share(fancy) > share(plain));
});

test('pickSpecies is deterministic under a seeded rng and respects weights', () => {
  const pool = weightedSpeciesPool('reed-shallows', 'dawn', 1);
  const a = pickSpecies(pool, () => 0.0001);
  const b = pickSpecies(pool, () => 0.9999);
  assert.equal(a, pool[0].species);
  assert.equal(b, pool[pool.length - 1].species);
});

test('clock maps to phases across the day', () => {
  assert.equal(phaseForClock(5.5), 'dawn');
  assert.equal(phaseForClock(12), 'day');
  assert.equal(phaseForClock(18.5), 'dusk');
  assert.equal(phaseForClock(23), 'night');
  assert.equal(phaseForClock(2), 'night');
});

test('session records catches and summarises the day ledger', () => {
  let session = createSession();
  const perch = SPECIES[0];
  session = recordCatch(session, { species: perch, kg: 1.2, value: catchValue(perch, 1.2), spot: 'reed-shallows', phase: 'dawn' });
  session = recordCatch(session, { species: perch, kg: 0.8, value: catchValue(perch, 0.8), spot: 'reed-shallows', phase: 'day' });
  const summary = daySummary(session);
  assert.equal(summary.count, 2);
  assert.ok(Math.abs(summary.totalKg - 2.0) < 1e-9);
  assert.equal(summary.totalValue, session.log.reduce((a, c) => a + c.value, 0));
  assert.equal(summary.best.species.id, perch.id);
  assert.ok(Math.abs(summary.best.kg - 1.2) < 1e-9);
});

test('advancing the clock rolls into the next day after midnight', () => {
  const session = { ...createSession(), clock: 23.5, day: 1 };
  const next = advanceClock(session, 1.2);
  assert.equal(next.day, 2);
  assert.ok(Math.abs(next.clock - 0.7) < 1e-9);
});
