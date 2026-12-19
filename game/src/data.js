// Aurora Post catalogue: regions, mail routes, aircraft, paint and honours.
export const REGIONS = [
  { id:'inner', name:'Inner Fjord', hue:'#57e6c9', note:'Calm water, village lights, first mail runs' },
  { id:'outer', name:'Outer Skerries', hue:'#6fc7ff', note:'Lighthouses, reefs and crosswind landings' },
  { id:'high', name:'High Passes', hue:'#c9a7ff', note:'Snow saddles, thin air, short strips' },
  { id:'night', name:'Aurora Reach', hue:'#8dff9a', note:'Full dark, aurora curtains, beacon flying' },
];
export const ROUTES = [
  { id:'r1', region:0, name:'Brattvik Dawn Post', from:'Brattvik', to:'Sundal', km:18, rings:6, drops:2, photos:1, par:150, reward:420, diff:1, weather:'Calm · vis 24 km', wind:2, gust:0.2, strip:820, seed:1103 },
  { id:'r2', region:0, name:'Ferry Lights Circuit', from:'Sundal', to:'Aurland', km:24, rings:8, drops:2, photos:2, par:185, reward:610, diff:2, weather:'Light breeze · vis 18 km', wind:6, gust:0.5, strip:760, seed:2207 },
  { id:'r3', region:1, name:'Lighthouse Parcel Chain', from:'Aurland', to:'Vikoy', km:31, rings:9, drops:3, photos:2, par:220, reward:880, diff:2, weather:'Sea mist patches', wind:9, gust:0.8, strip:700, seed:3311 },
  { id:'r4', region:1, name:'Skerry Medicine Run', from:'Vikoy', to:'Hamaroy', km:36, rings:10, drops:3, photos:2, par:245, reward:1150, diff:3, weather:'Crosswind 14 kt', wind:14, gust:1.2, strip:640, seed:4417 },
  { id:'r5', region:2, name:'Snow Saddle Express', from:'Hamaroy', to:'Geiranger', km:42, rings:11, drops:3, photos:3, par:275, reward:1480, diff:3, weather:'Turbulence over ridge', wind:12, gust:1.7, strip:580, seed:5521 },
  { id:'r6', region:2, name:'Glacier Photo Survey', from:'Geiranger', to:'Olden', km:48, rings:12, drops:2, photos:5, par:310, reward:1760, diff:4, weather:'Katabatic gusts', wind:17, gust:2.1, strip:540, seed:6637 },
  { id:'r7', region:3, name:'Aurora Night Mail', from:'Olden', to:'Tromvik', km:55, rings:13, drops:4, photos:3, par:340, reward:2250, diff:4, weather:'Clear dark · aurora strong', wind:10, gust:1.0, strip:620, seed:7741 },
  { id:'r8', region:3, name:'The Longest Night Run', from:'Tromvik', to:'Nordlys', km:68, rings:16, drops:5, photos:4, par:420, reward:3400, diff:5, weather:'Wind shear on final', wind:19, gust:2.6, strip:500, seed:8849 },
];
export const PLANES = [
  { id:'p1', name:'Fjord Sparrow', maker:'Brattvik Works', role:'Trainer mailplane', cruise:112, maxSpeed:168, stall:54, climb:7.5, turn:1.15, fuel:180, cargo:120, drag:0.92, color:'#f2b544', accent:'#274b73', desc:'Forgiving wings, honest stall, beloved by first-year post pilots.' },
  { id:'p2', name:'Skerry Gull', maker:'Vikoy Marine', role:'Amphibian courier', cruise:128, maxSpeed:196, stall:62, climb:8.8, turn:1.0, fuel:240, cargo:210, drag:1.0, color:'#e8eef2', accent:'#c94f42', desc:'Hull floats and a broad wing for reef strips and harbour drops.' },
  { id:'p3', name:'Aurora Lynx', maker:'Nordlys Aero', role:'Fast night courier', cruise:154, maxSpeed:248, stall:74, climb:11.5, turn:1.28, fuel:300, cargo:160, drag:0.82, color:'#24365e', accent:'#57e6c9', desc:'Slick, quick and twitchy; beacon paint drinks the aurora light.' },
  { id:'p4', name:'Olden Ox', maker:'Geiranger Heavy', role:'Heavy parcel hauler', cruise:118, maxSpeed:184, stall:58, climb:6.4, turn:0.82, fuel:420, cargo:520, drag:1.12, color:'#7d9b5a', accent:'#f0d48a', desc:'Carries a village winter in one load, lands like a falling barn if rushed.' },
  { id:'p5', name:'Glasswing Surveyor', maker:'Olden Optics', role:'Photo survey ship', cruise:122, maxSpeed:188, stall:56, climb:9.2, turn:1.08, fuel:260, cargo:90, drag:0.9, color:'#b9d9e8', accent:'#7a4fa3', desc:'Bubble canopy and camera bay; photo points pay double.' },
];
export const PAINTS = [
  { name:'Post Ochre', body:'#f2b544', trim:'#274b73' }, { name:'Harbour Red', body:'#e8eef2', trim:'#c94f42' },
  { name:'Aurora Night', body:'#24365e', trim:'#57e6c9' }, { name:'Moss & Cream', body:'#7d9b5a', trim:'#f0d48a' },
  { name:'Glacier Glass', body:'#b9d9e8', trim:'#7a4fa3' }, { name:'Ember Dusk', body:'#8a3b2e', trim:'#ffd166' },
];
export const ACHIEVEMENTS = [
  { id:'first', icon:'✉', name:'First Delivery', text:'Complete any mail route' },
  { id:'rings', icon:'◎', name:'Threading the Fjord', text:'Pass 8 rings in one flight' },
  { id:'drop', icon:'▣', name:'Porch Perfect', text:'Land 3 parcels in the drop circles' },
  { id:'photo', icon:'◉', name:'Aurora Archivist', text:'Photograph 3 survey points' },
  { id:'grease', icon:'✦', name:'Greased It', text:'Touch down under 1.2 m/s sink' },
  { id:'night', icon:'☾', name:'Night Postmaster', text:'Finish an Aurora Reach route' },
  { id:'fuel', icon:'⛽', name:'Running on Fumes', text:'Land with under 12% fuel' },
  { id:'s', icon:'S', name:'S-Class Courier', text:'Earn an S grade on any route' },
];
export const TUTORIAL = [
  'W / S or ↑ ↓ — pitch   ·   A / D or ← → — bank and turn',
  'R / F or Shift / Ctrl — throttle   ·   Mouse drag also steers',
  'Fly through gold rings · press SPACE over a drop circle / photo point',
  'B flaps · G gear · P pause · M mute · Land on the lit strip to finish',
];
// Hangar upgrade shop: bought with kroner banked from delivered mail,
// three levels each, applied to whichever airframe you take out.
export const UPGRADES = [
  { id:'engine', name:'Engine tune', short:'ENG', costs:[300, 650, 1200],
    blurb:'+7% top speed and climb per level', apply(p, lvl) { p.maxSpeed = Math.round(p.maxSpeed * (1 + lvl * 0.07)); p.climb *= 1 + lvl * 0.08; p.cruise = Math.round(p.cruise * (1 + lvl * 0.04)); } },
  { id:'tank', name:'Long-range tank', short:'TNK', costs:[260, 560, 1050],
    blurb:'+22% fuel capacity per level', apply(p, lvl) { p.fuel = Math.round(p.fuel * (1 + lvl * 0.22)); } },
  { id:'flaps', name:'Slotted flaps', short:'FLP', costs:[240, 520, 980],
    blurb:'flaps bite harder: lower stall per level', apply(p, lvl) { p.flapPower = 0.16 + lvl * 0.045; p.stall = Math.round(p.stall * (1 - lvl * 0.03)); } },
  { id:'rack', name:'Cargo rack', short:'RCK', costs:[220, 480, 900],
    blurb:'+30% cargo capacity per level', apply(p, lvl) { p.cargo = Math.round(p.cargo * (1 + lvl * 0.3)); } },
];
export function applyUpgrades(base, levels) {
  const p = { ...base, flapPower: 0.16 };
  for (const up of UPGRADES) {
    const lvl = Math.min(3, Math.max(0, levels[up.id] || 0));
    if (lvl) up.apply(p, lvl);
  }
  return p;
}
export function upgradeCost(id, levels) {
  const up = UPGRADES.find(u => u.id === id);
  const lvl = levels[id] || 0;
  return lvl >= 3 ? null : up.costs[lvl];
}
// Daily challenge: one seeded contract per calendar day — a fixed route
// with a twist, a tighter par and half-again the reward.
const DAILY_TWISTS = [
  { id:'headwind', name:'Headwind contract', note:'wind +8 kt all the way', windAdd:8, parMul:1, rewardMul:1.5 },
  { id:'tightpar', name:'Tight par contract', note:'par cut by 15%', windAdd:0, parMul:0.85, rewardMul:1.6 },
  { id:'heavy', name:'Heavy rack contract', note:'double parcels aboard', windAdd:3, parMul:1.05, rewardMul:1.7 },
  { id:'dark', name:'Dark channel contract', note:'gusts up, reward up', windAdd:5, parMul:0.95, rewardMul:1.8 },
];
export function dailyChallenge(date = new Date()) {
  const stamp = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  const rnd = mulberry(stamp * 37 + 5);
  const routeIndex = Math.floor(rnd() * ROUTES.length);
  const twist = DAILY_TWISTS[Math.floor(rnd() * DAILY_TWISTS.length)];
  const base = ROUTES[routeIndex];
  return {
    stamp, routeIndex, twist,
    route: { ...base, name: `${base.name} · DAILY`, wind: base.wind + twist.windAdd,
      gust: base.gust * (twist.id === 'dark' ? 1.7 : 1.15),
      par: Math.round(base.par * twist.parMul),
      reward: Math.round(base.reward * twist.rewardMul),
      drops: twist.id === 'heavy' ? base.drops * 2 : base.drops },
  };
}
export function gradeFor(score, route) {
  const ratio = score / Math.max(1, route.reward * 2.4);
  if (ratio >= 0.92) return 'S'; if (ratio >= 0.74) return 'A';
  if (ratio >= 0.55) return 'B'; if (ratio >= 0.36) return 'C'; return 'D';
}
export function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  return `${String(Math.floor(sec / 60)).padStart(2,'0')}:${String(sec % 60).padStart(2,'0')}`;
}
export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
