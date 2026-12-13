// The fish of Lantern Tide: every species the ledger can record, with the
// colours the renderer paints it in and the waters it haunts. Original
// names and art direction throughout — a quiet harbour at the edge of a
// lantern-lit bay.

export const RARITY_TIERS = ['common', 'uncommon', 'rare', 'legendary'];

// Rarity also prices the catch: a rare kilo is worth more than a common one.
export const RARITY_VALUE_MULTIPLIER = {
  common: 1,
  uncommon: 1.8,
  rare: 3.4,
  legendary: 7,
};

// shape: 'round' | 'long' | 'flat' | 'eel' drives the silhouette in fish-art.
// pattern: 'plain' | 'stripes' | 'spots' | 'glow' | 'band'.
export const SPECIES = [
  {
    id: 'reed-perch', name: 'Reed Perch', rarity: 'common',
    minKg: 0.2, maxKg: 1.4, coinsPerKg: 9, strength: 2,
    spots: ['reed-shallows', 'lantern-pier'], phases: ['dawn', 'day', 'dusk'],
    shape: 'round', pattern: 'stripes',
    body: '#7fae5a', belly: '#e8e3b8', fin: '#4c7a3a', accent: '#33512a',
    note: 'Bold little perch that crowd the reeds at first light.',
  },
  {
    id: 'mud-minnow', name: 'Mud Minnow', rarity: 'common',
    minKg: 0.05, maxKg: 0.4, coinsPerKg: 7, strength: 1,
    spots: ['reed-shallows'], phases: ['dawn', 'day', 'dusk', 'night'],
    shape: 'long', pattern: 'plain',
    body: '#a8a29a', belly: '#e6e1d5', fin: '#7d766b', accent: '#5c564c',
    note: 'Bait thieves. The harbour cats adore them.',
  },
  {
    id: 'harbour-mullet', name: 'Harbour Mullet', rarity: 'common',
    minKg: 0.4, maxKg: 2.2, coinsPerKg: 10, strength: 3,
    spots: ['lantern-pier', 'reed-shallows'], phases: ['day', 'dusk'],
    shape: 'long', pattern: 'stripes',
    body: '#8fa3b0', belly: '#eef2f0', fin: '#5d7484', accent: '#41586a',
    note: 'Silver commuters that cruise the pier pilings in schools.',
  },
  {
    id: 'dusk-bream', name: 'Dusk Bream', rarity: 'common',
    minKg: 0.5, maxKg: 2.6, coinsPerKg: 11, strength: 3,
    spots: ['lantern-pier', 'moon-reef'], phases: ['dusk', 'night'],
    shape: 'flat', pattern: 'plain',
    body: '#b08a5e', belly: '#f0dfc2', fin: '#7d5c3a', accent: '#5e4227',
    note: 'Coppery bream that rise when the lanterns are lit.',
  },
  {
    id: 'kelp-darter', name: 'Kelp Darter', rarity: 'uncommon',
    minKg: 0.3, maxKg: 1.6, coinsPerKg: 16, strength: 4,
    spots: ['moon-reef', 'reed-shallows'], phases: ['day', 'dusk'],
    shape: 'long', pattern: 'spots',
    body: '#3f8f7a', belly: '#cfe8d8', fin: '#27685a', accent: '#174a3f',
    note: 'A green arrow that lives inside the kelp beds.',
  },
  {
    id: 'lantern-koi', name: 'Lantern Koi', rarity: 'uncommon',
    minKg: 0.8, maxKg: 3.8, coinsPerKg: 18, strength: 4,
    spots: ['lantern-pier'], phases: ['dawn', 'dusk', 'night'],
    shape: 'round', pattern: 'band',
    body: '#e07840', belly: '#fbe8d0', fin: '#b65324', accent: '#ffffff',
    note: 'Escaped ornamental koi, fat on harbour scraps and compliments.',
  },
  {
    id: 'glass-eel', name: 'Glass Eel', rarity: 'uncommon',
    minKg: 0.2, maxKg: 1.1, coinsPerKg: 20, strength: 5,
    spots: ['moon-reef', 'lantern-pier'], phases: ['night'],
    shape: 'eel', pattern: 'glow',
    body: '#9fd8d2', belly: '#e4f6f2', fin: '#5fa8a0', accent: '#2e7a72',
    note: 'Nearly transparent; you see the lantern light through it.',
  },
  {
    id: 'storm-jack', name: 'Storm Jack', rarity: 'uncommon',
    minKg: 1.0, maxKg: 4.5, coinsPerKg: 17, strength: 6,
    spots: ['moon-reef'], phases: ['day', 'dusk'],
    shape: 'long', pattern: 'band',
    body: '#4a6fa5', belly: '#dfe9f5', fin: '#2f4d7a', accent: '#f2c14e',
    note: 'Runs hard and sideways, like it is late for weather.',
  },
  {
    id: 'ember-trout', name: 'Ember Trout', rarity: 'rare',
    minKg: 0.6, maxKg: 3.2, coinsPerKg: 26, strength: 6,
    spots: ['reed-shallows', 'moon-reef'], phases: ['dawn', 'dusk'],
    shape: 'long', pattern: 'spots',
    body: '#c65b39', belly: '#f7e3c8', fin: '#8f3c22', accent: '#5e2413',
    note: 'Rust-red trout that only feed in the amber hours.',
  },
  {
    id: 'moon-moth-fish', name: 'Moon Mothfish', rarity: 'rare',
    minKg: 0.4, maxKg: 1.9, coinsPerKg: 30, strength: 5,
    spots: ['moon-reef'], phases: ['night'],
    shape: 'flat', pattern: 'glow',
    body: '#c9c3e8', belly: '#f2efff', fin: '#8d84c4', accent: '#5c5396',
    note: 'Pale fins like wings; it follows moonlight on the water.',
  },
  {
    id: 'gilded-sturgeon', name: 'Gilded Sturgeon', rarity: 'rare',
    minKg: 3.0, maxKg: 12.0, coinsPerKg: 24, strength: 8,
    spots: ['lantern-pier', 'moon-reef'], phases: ['dawn', 'night'],
    shape: 'long', pattern: 'band',
    body: '#a8894a', belly: '#efe3c2', fin: '#77602f', accent: '#4e3f1c',
    note: 'An armoured old-timer with a gilded stripe down each flank.',
  },
  {
    id: 'tidewyrm', name: 'Old Tidewyrm', rarity: 'legendary',
    minKg: 6.0, maxKg: 18.0, coinsPerKg: 40, strength: 10,
    spots: ['moon-reef'], phases: ['night', 'dawn'],
    shape: 'eel', pattern: 'glow',
    body: '#2e5e6e', belly: '#bfe0d8', fin: '#1c404e', accent: '#7fe8c8',
    note: 'The harbour legend: a serpent of green light under the reef.',
  },
  {
    id: 'cinder-carp', name: 'Cinder Carp', rarity: 'legendary',
    minKg: 2.5, maxKg: 9.0, coinsPerKg: 36, strength: 9,
    spots: ['reed-shallows'], phases: ['dusk', 'night'],
    shape: 'round', pattern: 'spots',
    body: '#3a3230', belly: '#8a6a52', fin: '#241f1d', accent: '#ff8a3c',
    note: 'Charcoal scales flecked with ember-orange. Warm to the touch.',
  },
];

const BY_ID = new Map(SPECIES.map((s) => [s.id, s]));

export function speciesById(id) {
  return BY_ID.get(id) ?? null;
}

// Roll a weight for a landed fish: skewed toward the small end, so a
// near-maximum specimen is a story, not a routine.
export function rollWeightKg(species, rng) {
  const t = Math.pow(rng(), 1.6);
  const kg = species.minKg + (species.maxKg - species.minKg) * t;
  return Math.round(kg * 100) / 100;
}
