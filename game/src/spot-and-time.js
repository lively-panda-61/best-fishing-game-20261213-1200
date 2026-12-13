// Where and when you fish decides what bites. Three spots around the
// harbour, four phases of the day, and a weighted pool built from both
// plus the bait on the hook.

import { SPECIES } from './species-data.js';

export const SPOTS = [
  {
    id: 'reed-shallows', name: 'Reed Shallows',
    blurb: 'Warm shallows among the reeds. Perch, carp and amber-hour trout.',
    depth: 'shallow',
  },
  {
    id: 'lantern-pier', name: 'Lantern Pier',
    blurb: 'The old pier under the harbour lanterns. Koi and bream gather here.',
    depth: 'mid',
  },
  {
    id: 'moon-reef', name: 'Moon Reef',
    blurb: 'Cold deep water past the reef. Jacks, mothfish and the Tidewyrm.',
    depth: 'deep',
  },
];

export const DAY_PHASES = [
  { id: 'dawn', name: 'Dawn', from: 4.5, to: 8 },
  { id: 'day', name: 'Day', from: 8, to: 17 },
  { id: 'dusk', name: 'Dusk', from: 17, to: 20.5 },
  { id: 'night', name: 'Night', from: 20.5, to: 28.5 }, // wraps past midnight
];

export function phaseForClock(clock) {
  const h = ((clock % 24) + 24) % 24;
  if (h >= 4.5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 20.5) return 'dusk';
  return 'night';
}

export function phaseName(phaseId) {
  return DAY_PHASES.find((p) => p.id === phaseId)?.name ?? phaseId;
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) ?? null;
}

const RARITY_BASE_WEIGHT = {
  common: 100,
  uncommon: 42,
  rare: 13,
  legendary: 2.2,
};

// The bite pool for a spot, phase and bait power: every species that
// visits this water at this hour, weighted by rarity, with better bait
// lifting the rarer entries. A species in its favourite phase (first
// listed) bites a little keener.
export function weightedSpeciesPool(spotId, phaseId, baitPower) {
  const pool = [];
  for (const species of SPECIES) {
    if (!species.spots.includes(spotId)) continue;
    if (!species.phases.includes(phaseId)) continue;
    let weight = RARITY_BASE_WEIGHT[species.rarity];
    if (species.phases[0] === phaseId) weight *= 1.5;
    if (species.rarity !== 'common') weight *= 1 + (baitPower - 1) * 0.55;
    pool.push({ species, weight });
  }
  return pool;
}

// Weighted pick with an injectable rng (tests pin it to the ends).
export function pickSpecies(pool, rng) {
  if (pool.length === 0) return null;
  const total = pool.reduce((sum, e) => sum + e.weight, 0);
  let roll = rng() * total;
  for (const entry of pool) {
    roll -= entry.weight;
    if (roll <= 0) return entry.species;
  }
  return pool[pool.length - 1].species;
}

// How long a cast waits for a bite, in seconds: deep water and night
// fishing ask for patience; good bait shortens the wait.
export function biteWaitSeconds(spotId, phaseId, baitPower, rng) {
  const base = spotId === 'moon-reef' ? 5.5 : spotId === 'lantern-pier' ? 4.2 : 3.4;
  const nightFactor = phaseId === 'night' ? 1.25 : 1;
  const baitFactor = 1 - Math.min(0.35, (baitPower - 1) * 0.1);
  return (base * nightFactor * baitFactor) * (0.55 + rng() * 0.9);
}
