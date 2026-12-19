// Fjord world generation: water channel, islands, villages, beacons and objectives.
import { mulberry } from './data.js';

export const WORLD = { length: 26000, channelHalf: 1500, stripZ: 24400, ceiling: 2600 };

export function buildWorld(route) {
  const rnd = mulberry(route.seed * 7919 + 17);
  const islands = [], villages = [], lights = [], trees = [], peaks = [], objectives = [];
  for (let z = 900; z < WORLD.length - 3800; z += 650 + rnd() * 900) {
    const side = rnd() < 0.5 ? -1 : 1;
    const isl = { x: side * (950 + rnd() * 1500), z, r: 420 + rnd() * 760, h: 90 + rnd() * 330, snow: rnd() };
    islands.push(isl);
    if (rnd() < 0.72) {
      const v = { x: isl.x * 0.82, z: z + (rnd() - 0.5) * 300, name: pickName(rnd), houses: 5 + Math.floor(rnd() * 9), seed: rnd() * 999 };
      villages.push(v);
      for (let i = 0; i < v.houses; i++) lights.push({ x: v.x + (rnd() - 0.5) * 420, z: v.z + (rnd() - 0.5) * 260, warm: rnd() });
    }
    for (let i = 0; i < 16; i++) trees.push({ x: isl.x + (rnd() - 0.5) * isl.r * 1.5, z: z + (rnd() - 0.5) * isl.r, s: 0.7 + rnd() });
  }
  for (let i = 0; i < 46; i++) peaks.push({ side: i % 2 ? 1 : -1, z: i * 620 + rnd() * 300, h: 520 + rnd() * 900, w: 900 + rnd() * 1300, snow: 0.45 + rnd() * 0.5 });
  const lighthouses = [];
  for (let i = 0; i < 5; i++) lighthouses.push({ x: (i % 2 ? 1 : -1) * (760 + rnd() * 260), z: 3200 + i * 4600 + rnd() * 900, phase: rnd() * 6.28 });
  // Objective chain down the channel: rings, then interleaved drops and photos.
  const total = route.rings + route.drops + route.photos;
  const kinds = [];
  for (let i = 0; i < route.rings; i++) kinds.push('ring');
  for (let i = 0; i < route.drops; i++) kinds.splice(2 + i * 3, 0, 'drop');
  for (let i = 0; i < route.photos; i++) kinds.splice(4 + i * 4, 0, 'photo');
  kinds.slice(0, total).forEach((kind, i) => {
    const z = 2600 + (i + 1) * ((WORLD.stripZ - 5200) / (total + 1));
    objectives.push({
      kind, index: i, z, done: false, missed: false,
      x: Math.sin(i * 1.35 + route.seed) * 620 + (rnd() - 0.5) * 240,
      alt: kind === 'ring' ? 300 + (i % 4) * 150 + rnd() * 90 : kind === 'photo' ? 520 + rnd() * 240 : 0,
      radius: kind === 'ring' ? 150 : 330,
      label: kind === 'ring' ? `Ring ${i + 1}` : kind === 'drop' ? 'Parcel drop' : 'Photo point',
    });
  });
  const stars = Array.from({ length: 260 }, () => ({ x: rnd(), y: rnd() * 0.55, s: rnd() * 1.8 + 0.4, tw: rnd() * 6.28 }));
  return { islands, villages, lights, trees, peaks, lighthouses, objectives, stars, route };
}
const NAMES = ['Brattvik','Sundal','Aurland','Vikoy','Hamaroy','Geiranger','Olden','Tromvik','Nordlys','Flam','Balestrand','Undredal'];
function pickName(rnd) { return NAMES[Math.floor(rnd() * NAMES.length)]; }

export function channelCentre(z) { return Math.sin(z / 5200) * 420; }
export function terrainHeight(world, x, z) {
  let h = 0;
  for (const isl of world.islands) {
    const dx = x - isl.x, dz = (z - isl.z) * 1.25, d = Math.hypot(dx, dz);
    if (d < isl.r) h = Math.max(h, isl.h * Math.cos((d / isl.r) * Math.PI * 0.5) ** 1.4);
  }
  const wall = Math.max(0, Math.abs(x - channelCentre(z)) - WORLD.channelHalf);
  if (wall > 0) h = Math.max(h, Math.min(1500, wall * 0.55));
  return h;
}
