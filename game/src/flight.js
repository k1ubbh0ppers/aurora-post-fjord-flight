// Flight model: throttle, pitch, bank, stall, flaps, gear, fuel, wind and landing judgement.
import { WORLD, terrainHeight, channelCentre } from './world.js';
import { makeManifest, cargoKg, cargoRatio, dropHeaviest, stepWeather, stepGhost } from './systems.js';

export function newFlight(plane, route) {
  return {
    x: channelCentre(400), z: 400, alt: 340, heading: 0, pitch: 0, bank: 0,
    speed: plane.cruise * 0.92, vspeed: 0, throttle: 0.62, fuel: 1,
    flaps: 0, gear: false, stalled: false, warning: '', time: 0,
    score: 0, rings: 0, drops: 0, photos: 0, parcels: route.drops + 1,
    events: [], finished: false, crashed: false, sinkAtTouch: 0, touchdownSpeed: 0,
    shake: 0, windX: route.wind, gustPhase: Math.random() * 10,
    manifest: makeManifest(route), ghost: null, weatherPlan: null,
    weatherActive: '', weatherNext: null, weatherLeft: 0, gustMul: 1, wxDrag: 0,
    auroraBonus: 0, auroraBanked: 0, beatGhost: false,
  };
}
export function stepFlight(f, plane, route, world, input, dt) {
  if (f.finished) return;
  f.time += dt; f.events.length = 0;
  for (const ev of stepWeather(f, route, dt)) f.events.push(ev);
  for (const ev of stepGhost(f, route, dt)) f.events.push(ev);
  const load = cargoRatio(f, plane);
  const gust = (Math.sin(f.time * 0.9 + f.gustPhase) * route.gust + Math.sin(f.time * 2.7) * route.gust * 0.4) * (f.gustMul || 1);
  // Controls ease toward targets so the aeroplane feels weighty, not twitchy.
  const pitchTarget = input.pitch * 0.42, bankTarget = input.roll * 0.95;
  f.pitch += (pitchTarget - f.pitch) * Math.min(1, dt * 3.2);
  f.bank += (bankTarget - f.bank) * Math.min(1, dt * 2.6);
  f.heading += Math.sin(f.bank) * plane.turn * dt * (120 / Math.max(60, f.speed)) * 0.55;
  f.throttle = clamp(f.throttle + input.throttle * dt * 0.55, 0, 1);
  // Energy: thrust pushes toward max speed, drag and climbing bleed it off.
  const flapDrag = f.flaps * 0.14, gearDrag = f.gear ? 0.1 : 0;
  const thrust = f.throttle * 20;
  const drag = (f.speed / plane.maxSpeed) ** 2 * 32 * plane.drag * (1 + flapDrag + gearDrag + (f.wxDrag || 0) + load * 0.05);
  const gravityAlong = Math.sin(f.pitch) * 34;
  f.speed = clamp(f.speed + (thrust - drag - gravityAlong) * dt * 1.6, 0, plane.maxSpeed * 1.18);
  const stallSpeed = plane.stall * (1 - f.flaps * (plane.flapPower || 0.16)) * (1 + load * 0.16);
  f.stalled = f.speed < stallSpeed && f.alt > terrainHeight(world, f.x, f.z) + 26;
  let lift = (f.speed - stallSpeed) / 90;
  f.vspeed = Math.sin(f.pitch) * f.speed * 0.28 * clamp(lift, -0.4, 1.4) * (plane.climb / 8) * (1 - load * 0.22);
  if (f.stalled) { f.vspeed -= 9 + (stallSpeed - f.speed) * 0.22; f.shake = Math.min(1, f.shake + dt * 3); }
  else f.shake = Math.max(0, f.shake - dt * 2.4);
  if (gust > 1.1) f.shake = Math.max(f.shake, Math.min(0.7, gust * 0.22));
  f.alt += f.vspeed * dt;
  const ground = terrainHeight(world, f.x, f.z);
  const fwd = f.speed / 3.6 * 3.6; // world metres per second, tuned for a 3-5 minute run
  f.z += Math.cos(f.heading) * fwd * dt;
  f.x += (Math.sin(f.heading) * fwd + (f.windX + gust * 6) * 0.55) * dt;
  f.x = clamp(f.x, -3400, 3400); f.alt = Math.min(f.alt, WORLD.ceiling);
  f.fuel = Math.max(0, f.fuel - dt * (0.0008 + f.throttle * 0.0019) * (180 / plane.fuel) * (1 + load * 0.35));
  if (f.fuel <= 0) { f.throttle = 0; f.warning = 'FUEL EXHAUSTED — glide to the strip'; }
  else if (f.stalled) f.warning = 'STALL — nose down, add power';
  else if (f.alt - ground < 90 && f.vspeed < -6) f.warning = 'SINK RATE — pull up';
  else if (f.fuel < 0.14) f.warning = 'LOW FUEL';
  else if (Math.abs(f.bank) > 0.8) f.warning = 'STEEP BANK';
  else f.warning = '';
  // Objectives resolve as the aeroplane crosses their plane.
  for (const o of world.objectives) {
    if (o.done || o.missed) continue;
    if (f.z > o.z + 60) {
      const dx = Math.abs(f.x - o.x);
      if (o.kind === 'ring') {
        const dy = Math.abs(f.alt - o.alt);
        if (dx < o.radius && dy < o.radius * 0.82) { o.done = true; f.rings++; f.score += 180; f.events.push({ type:'ring', text:`Ring clean +180` }); }
        else { o.missed = true; f.events.push({ type:'miss', text:'Ring missed' }); }
      } else if (o.kind === 'photo') {
        if (dx < 620 && Math.abs(f.alt - o.alt) < 420 && input.photoQueued) { /* handled in action */ }
        else if (f.z > o.z + 900) { o.missed = true; f.events.push({ type:'miss', text:'Photo point passed' }); }
      } else if (f.z > o.z + 900) { o.missed = true; f.events.push({ type:'miss', text:'Drop circle passed' }); }
    }
  }
  // Touchdown: on the strip near the end, or anywhere else the hard way.
  const onStrip = Math.abs(f.z - WORLD.stripZ) < route.strip && Math.abs(f.x - channelCentre(WORLD.stripZ)) < 210;
  if (f.alt <= ground + 4) {
    f.alt = ground + 4; f.sinkAtTouch = Math.abs(Math.min(0, f.vspeed)); f.touchdownSpeed = f.speed;
    if (onStrip && f.gear && f.speed < plane.cruise * 1.25 && f.sinkAtTouch < 6.5) {
      f.finished = true; f.beatGhost = !f.ghost || !f.ghost.finished;
      f.events.push({ type:'landed', text: f.beatGhost ? 'Touchdown — ahead of the ghost' : 'Touchdown' });
    } else if (onStrip && !f.gear) { f.finished = true; f.crashed = true; f.events.push({ type:'crash', text:'Gear-up landing — mail survived, pride did not' }); }
    else if (f.speed > 40 || f.sinkAtTouch > 4) { f.finished = true; f.crashed = true; f.events.push({ type:'crash', text: ground > 8 ? 'Struck the hillside' : 'Ditched in the fjord' }); }
  }
  if (f.z > WORLD.length - 300 && !f.finished) { f.finished = true; f.crashed = true; f.events.push({ type:'crash', text:'Flew past the strip into the dark' }); }
}
export function actionButton(f, plane, world) {
  // One button, context aware: parcel over a drop circle, shutter over a photo point.
  let best = null, bestD = 1e9;
  for (const o of world.objectives) {
    if (o.done || o.missed || o.kind === 'ring') continue;
    const d = Math.hypot(f.x - o.x, (f.z - o.z) * 0.7);
    if (d < bestD) { bestD = d; best = o; }
  }
  if (!best || bestD > 950) return { type:'none', text:'No drop circle or photo point in range' };
  if (best.kind === 'drop') {
    if (f.parcels <= 0) return { type:'none', text:'Parcel rack empty' };
    f.parcels--; best.done = true; f.drops++;
    const item = dropHeaviest(f);
    const accuracy = Math.max(0, 1 - bestD / 950);
    let pts = Math.round(140 + accuracy * 220 + (item ? item.kg * 2 : 0));
    if (item && item.fragile && accuracy > 0.7) pts += 90;
    f.score += pts;
    const what = item ? `${item.goods} (${item.kg} kg${item.fragile ? ', fragile intact' : ''})` : 'Parcel';
    return { type:'drop', text:`${what} away — ${accuracy > 0.75 ? 'porch perfect' : accuracy > 0.45 ? 'in the circle' : 'close enough'} +${pts} · rack now ${cargoKg(f)} kg` };
  }
  best.done = true; f.photos++;
  const framed = Math.max(0, 1 - Math.abs(f.alt - best.alt) / 500);
  const surge = f.weatherActive === 'aurora' ? 2 : 1;
  const pts = Math.round((120 + framed * 180) * (plane.id === 'p5' ? 2 : 1) * surge);
  f.score += pts;
  return { type:'photo', text: surge > 1 ? `Aurora surge frame — double pay +${pts}` : `Survey frame captured +${pts}` };
}
export function landingBonus(f, route) {
  if (f.crashed) return 0;
  const sink = f.sinkAtTouch, speedPenalty = Math.max(0, f.touchdownSpeed - 95) * 3;
  return Math.max(60, Math.round(420 - sink * 55 - speedPenalty));
}
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
