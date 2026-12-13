// Coins, catch prices and the harbour shop. Pure functions over plain
// wallet objects so the tests can price a whole day without a browser.

import { RARITY_VALUE_MULTIPLIER } from './species-data.js';

// What the fishmonger pays for one catch, in whole coins.
export function catchValue(species, kg) {
  const raw = species.coinsPerKg * kg * RARITY_VALUE_MULTIPLIER[species.rarity];
  return Math.max(1, Math.round(raw));
}

// Gear tiers. `power` means something different per kind and the game
// reads it accordingly:
//   rod  -> cast distance multiplier and hook-window generosity
//   line -> tension headroom before the snap
//   bait -> pull toward rarer species in the bite pool
const CATALOG = [
  { id: 'rod-bamboo', kind: 'rod', name: 'Bamboo Rod', price: 0, power: 1,
    blurb: 'A trusty cane pole. Casts short, bends honest.' },
  { id: 'rod-willow', kind: 'rod', name: 'Willow Rod', price: 120, power: 1.35,
    blurb: 'Springy willow: longer casts, kinder hook timing.' },
  { id: 'rod-carbon', kind: 'rod', name: 'Carbon Rod', price: 380, power: 1.8,
    blurb: 'Feather-light carbon. Reach the deep water past the reef.' },
  { id: 'rod-lanternwood', kind: 'rod', name: 'Lanternwood Rod', price: 900, power: 2.4,
    blurb: 'Carved from pier timber; the tip glows at dusk.' },

  { id: 'line-twine', kind: 'line', name: 'Twine Line', price: 0, power: 1,
    blurb: 'Harbour twine. Mind the tension or hear it sing, then snap.' },
  { id: 'line-braided', kind: 'line', name: 'Braided Line', price: 100, power: 1.5,
    blurb: 'Braided silk: half again the tension headroom.' },
  { id: 'line-steel', kind: 'line', name: 'Steel Leader', price: 340, power: 2.2,
    blurb: 'Wire leader for fish with opinions and teeth.' },
  { id: 'line-moonthread', kind: 'line', name: 'Moonthread Line', price: 820, power: 3.2,
    blurb: 'Spun glass thread. Nearly unbreakable, still honest.' },

  { id: 'bait-worm', kind: 'bait', name: 'Garden Worms', price: 0, power: 1,
    blurb: 'Dug at dawn. Everything bites a worm, mostly the small things.' },
  { id: 'bait-shrimp', kind: 'bait', name: 'Brine Shrimp', price: 90, power: 2,
    blurb: 'Salted shrimp draws the choosier mouths.' },
  { id: 'bait-lure', kind: 'bait', name: 'Copper Lure', price: 300, power: 3,
    blurb: 'A flashing copper spoon. Predators cannot help themselves.' },
  { id: 'bait-glow', kind: 'bait', name: 'Glow Midge', price: 750, power: 4,
    blurb: 'A lantern-midge imitation that shines under water.' },
];

export function shopCatalog() {
  return CATALOG.map((item) => ({ ...item }));
}

export function gearById(id) {
  const item = CATALOG.find((i) => i.id === id);
  return item ? { ...item } : null;
}

export function startingWallet() {
  return {
    coins: 40,
    gear: { rod: 'rod-bamboo', line: 'line-twine', bait: 'bait-worm' },
  };
}

export function canAfford(wallet, item) {
  return wallet.coins >= item.price;
}

// Returns a new wallet with the item bought and equipped, or null when
// the coins are short. The input wallet is never mutated.
export function applyPurchase(wallet, item) {
  if (!canAfford(wallet, item)) return null;
  if (wallet.gear[item.kind] === item.id) return null;
  return {
    coins: wallet.coins - item.price,
    gear: { ...wallet.gear, [item.kind]: item.id },
  };
}

// Power of the currently equipped piece of each kind, for the game loop.
export function equippedPower(wallet) {
  return {
    rod: gearById(wallet.gear.rod)?.power ?? 1,
    line: gearById(wallet.gear.line)?.power ?? 1,
    bait: gearById(wallet.gear.bait)?.power ?? 1,
  };
}
