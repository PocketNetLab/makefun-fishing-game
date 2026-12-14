// The pond's fish: rarity, size, points and how hard each one fights.
// depth 0 is the shallows by the dock, 1 is the deep middle of the pond.
export const SPECIES = [
  { name: 'Bluegill',    color: '#5b8dd9', belly: '#cfe3ff', depth: 0.15, weight: [0.2, 0.8], points: 10,  fight: 0.25 },
  { name: 'Yellow Perch',color: '#d9a441', belly: '#f7e3ae', depth: 0.35, weight: [0.4, 1.4], points: 25,  fight: 0.4 },
  { name: 'Rainbow Trout',color: '#7fb069', belly: '#f2c6c2', depth: 0.55, weight: [0.8, 2.6], points: 60,  fight: 0.6 },
  { name: 'Channel Catfish', color: '#6b7f9e', belly: '#d7dee9', depth: 0.78, weight: [1.5, 5.0], points: 130, fight: 0.8 },
  { name: 'Golden Koi',  color: '#f0b429', belly: '#fff3c4', depth: 0.95, weight: [1.0, 3.2], points: 300, fight: 1.0 },
];

// Pick a species for a cast that landed at depth d (0..1): each species is
// most likely near its home depth, so where you cast decides what can bite.
export function pickSpecies(d, rand = Math.random) {
  const weights = SPECIES.map((s) => Math.exp(-Math.pow((d - s.depth) / 0.28, 2)) + 0.02);
  let roll = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(species, rand = Math.random) {
  const [lo, hi] = species.weight;
  return lo + rand() * (hi - lo);
}
