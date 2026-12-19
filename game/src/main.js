// Aurora Post — Fjord Mail Run. Boot, input, state machine and the frame loop.
import { ROUTES, PLANES, PAINTS, ACHIEVEMENTS, TUTORIAL, gradeFor, applyUpgrades, upgradeCost, dailyChallenge } from './data.js';
import { makeRadio, pushRadio, towerMilestones, cargoKg, makeGhost } from './systems.js';
import { buildWorld, WORLD, channelCentre } from './world.js';
import { newFlight, stepFlight, actionButton, landingBonus, clamp } from './flight.js';
import { drawScene, W, H } from './render.js';
import { drawHUD } from './hud.js';
import { drawMenu, drawHangar, drawPause, drawResults, drawLogScreen, buttons } from './screens.js';
import { CockpitAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new CockpitAudio();
const store = {
  get(k, d) { try { const v = localStorage.getItem('aurora-post:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('aurora-post:' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const state = {
  screen: 'menu', routeIndex: 6, planeIndex: 2, paintIndex: 2,
  volume: store.get('volume', 0.7), quality: 1, invertY: false, muted: false,
  best: store.get('best', 0), flights: store.get('flights', 0),
  earned: new Set(store.get('earned', [])), log: store.get('log', []),
  wallet: store.get('wallet', 0), upgrades: store.get('upgrades', {}),
  daily: dailyChallenge(), dailyMode: false, dailyDone: store.get('dailyDone', 0),
  radio: makeRadio(), towerFlags: {},
  world: null, flight: null, result: null, toast: '', toastUntil: 0, startedAt: 0,
};
audio.volume = state.volume;
const keys = new Set(); let mouseSteer = null;
const input = { pitch: 0, roll: 0, throttle: 0, photoQueued: false };

function route() { return state.dailyMode ? state.daily.route : ROUTES[state.routeIndex]; }
function plane() { return applyUpgrades(PLANES[state.planeIndex], state.upgrades); }
function paint() { return PAINTS[state.paintIndex]; }
function backdropWorld() { if (!state.world) state.world = buildWorld(route()); return state.world; }
function backdropFlight(t) {
  const f = newFlight(plane(), route());
  f.z = 5200 + Math.sin(t * 0.05) * 300; f.x = channelCentre(f.z) + Math.sin(t * 0.13) * 260;
  f.alt = 560 + Math.sin(t * 0.21) * 60; f.bank = Math.sin(t * 0.17) * 0.24; f.pitch = Math.sin(t * 0.19) * 0.05;
  f.gear = false; f.speed = plane().cruise; f.throttle = 0.66; f.fuel = 0.82;
  return f;
}
function startFlight() {
  audio.ensure(); audio.click();
  state.world = buildWorld(route());
  state.flight = newFlight(plane(), route());
  state.screen = 'flight'; state.startedAt = performance.now();
  state.radio = makeRadio(); state.towerFlags = {};
  const f = state.flight;
  pushRadio(state.radio, 'tower', `${route().from} tower: wind ${route().wind} kt, cleared for the mail run`);
  pushRadio(state.radio, 'company', `Company: rack weighed at ${cargoKg(f)} kg - heaviest parcel drops first`);
  if (state.dailyMode) pushRadio(state.radio, 'company', `Company: daily ${state.daily.twist.name.toLowerCase()} - ${state.daily.twist.note}`);
  toast(`${route().from} tower: wind ${route().wind} kt, mail aboard. Good hunting.`);
}
function toast(text) { state.toast = text; state.toastUntil = performance.now() + 3400; }
function finishFlight() {
  const f = state.flight, r = route();
  const bonus = landingBonus(f, r);
  const timeBonus = !f.crashed && f.time <= r.par ? Math.round((r.par - f.time) * 4) : 0;
  const ghostBonus = !f.crashed && f.beatGhost ? 350 : 0;
  const total = f.score + bonus + timeBonus + ghostBonus + (f.crashed ? 0 : Math.round(r.reward * 0.35));
  const krEarned = f.crashed ? Math.round(r.reward * 0.08)
    : Math.round(r.reward * 0.6) + (f.beatGhost ? 120 : 0) + (state.dailyMode ? 200 : 0);
  state.wallet += krEarned; store.set('wallet', state.wallet);
  if (state.dailyMode && !f.crashed) { state.dailyDone = state.daily.stamp; store.set('dailyDone', state.dailyDone); }
  const grade = f.crashed ? 'D' : gradeFor(total, r);
  const unlocked = [];
  const award = id => { if (!state.earned.has(id)) { state.earned.add(id); unlocked.push(ACHIEVEMENTS.find(a => a.id === id)); } };
  if (!f.crashed) award('first');
  if (f.rings >= 8) award('rings');
  if (f.drops >= 3) award('drop');
  if (f.photos >= 3) award('photo');
  if (!f.crashed && f.sinkAtTouch < 1.2) award('grease');
  if (!f.crashed && r.region === 3) award('night');
  if (!f.crashed && f.fuel < 0.12) award('fuel');
  if (grade === 'S') award('s');
  state.flights++; state.best = Math.max(state.best, total);
  state.log.push(`${r.from}→${r.to} · ${grade} · ${total.toLocaleString()} pts${f.crashed ? ' · bent aeroplane' : ''}`);
  store.set('best', state.best); store.set('flights', state.flights);
  store.set('earned', [...state.earned]); store.set('log', state.log.slice(-12));
  state.result = { f, route: r, plane: plane(), grade, bonus: bonus + timeBonus + ghostBonus, total, unlocked, krEarned, walletAfter: state.wallet };
  state.screen = 'results';
  audio.setFlight(0, 0, false);
  if (!f.crashed) audio.fanfare(); else audio.thump();
}
function handleAction(id) {
  audio.ensure();
  if (id.startsWith('route:')) { state.routeIndex = +id.slice(6); state.dailyMode = false; state.world = buildWorld(route()); audio.click(); }
  else if (id.startsWith('plane:')) { state.planeIndex = +id.slice(6); audio.click(); }
  else if (id.startsWith('paint:')) { state.paintIndex = +id.slice(6); audio.click(); }
  else if (id === 'daily') {
    state.dailyMode = true; state.routeIndex = state.daily.routeIndex;
    state.world = buildWorld(route()); startFlight();
  }
  else if (id.startsWith('buy:')) {
    const upId = id.slice(4), cost = upgradeCost(upId, state.upgrades);
    if (cost !== null && state.wallet >= cost) {
      state.wallet -= cost;
      state.upgrades[upId] = (state.upgrades[upId] || 0) + 1;
      store.set('wallet', state.wallet); store.set('upgrades', state.upgrades);
      audio.chime();
    } else audio.warn();
  }
  else if (id === 'hangar') state.screen = 'hangar';
  else if (id === 'log') state.screen = 'log';
  else if (id === 'back') state.screen = 'menu';
  else if (id === 'fly' || id === 'again') startFlight();
  else if (id === 'resume') state.screen = 'flight';
  else if (id === 'quit') { state.screen = 'menu'; audio.setFlight(0, 0, false); }
  else if (id === 'set:volume') { state.volume = state.volume >= 0.95 ? 0.2 : state.volume + 0.2; audio.setVolume(state.volume); store.set('volume', state.volume); }
  else if (id === 'set:quality') state.quality = state.quality === 1 ? 0.5 : 1;
  else if (id === 'set:invert') state.invertY = !state.invertY;
  else if (id === 'set:mute') state.muted = audio.toggleMute();
}
canvas.addEventListener('pointerdown', e => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * W, y = (e.clientY - rect.top) / rect.height * H;
  const hit = [...buttons].reverse().find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (hit && state.screen !== 'flight') { handleAction(hit.id); return; }
  if (state.screen === 'flight') mouseSteer = { x, y };
});
canvas.addEventListener('pointermove', e => {
  if (!mouseSteer || state.screen !== 'flight') return;
  const rect = canvas.getBoundingClientRect();
  mouseSteer.x = (e.clientX - rect.left) / rect.width * W;
  mouseSteer.y = (e.clientY - rect.top) / rect.height * H;
});
addEventListener('pointerup', () => { mouseSteer = null; });
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  keys.add(k); audio.ensure();
  const f = state.flight;
  if (k === 'm') state.muted = audio.toggleMute();
  if (state.screen === 'flight' && f) {
    if (k === 'p' || k === 'escape') state.screen = 'pause';
    if (k === 'g') { f.gear = !f.gear; toast(f.gear ? 'Gear down — three greens' : 'Gear up'); audio.click(); }
    if (k === 'b') { f.flaps = (f.flaps + 1) % 3; toast(`Flaps ${['up', 'takeoff', 'landing'][f.flaps]}`); audio.click(); }
    if (k === ' ') { const r = actionButton(f, plane(), state.world); toast(r.text);
      if (r.type === 'drop') audio.thump(); else if (r.type === 'photo') audio.shutter(); else audio.warn(); }
  } else if (state.screen === 'pause' && (k === 'p' || k === 'escape')) state.screen = 'flight';
  else if (state.screen === 'menu' && k === 'enter') startFlight();
  else if (state.screen === 'menu' && k >= '1' && k <= '8') { state.routeIndex = +k - 1; state.world = buildWorld(route()); audio.click(); }
  else if (state.screen === 'menu' && k === 'h') state.screen = 'hangar';
  else if (state.screen === 'results' && k === 'enter') startFlight();
  else if ((state.screen === 'hangar' || state.screen === 'log') && k === 'escape') state.screen = 'menu';
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
function readInput() {
  let pitch = 0, roll = 0, throttle = 0;
  if (keys.has('w') || keys.has('arrowup')) pitch += 1;
  if (keys.has('s') || keys.has('arrowdown')) pitch -= 1;
  if (keys.has('a') || keys.has('arrowleft')) roll -= 1;
  if (keys.has('d') || keys.has('arrowright')) roll += 1;
  if (keys.has('r') || keys.has('shift')) throttle += 1;
  if (keys.has('f') || keys.has('control')) throttle -= 1;
  if (mouseSteer) {
    roll += clamp((mouseSteer.x - W / 2) / 330, -1, 1);
    pitch += clamp((H / 2 - mouseSteer.y) / 260, -1, 1);
  }
  input.pitch = clamp(state.invertY ? -pitch : pitch, -1, 1);
  input.roll = clamp(roll, -1, 1);
  input.throttle = throttle;
  return input;
}
// Screenshot presets: the game's own renderer posed at telling moments (?shot=1..4).
function applyShot(n) {
  state.routeIndex = 6; state.planeIndex = 2; state.paintIndex = 2;
  state.world = buildWorld(route());
  if (n === 2) {
    state.screen = 'menu'; state.best = 8420; state.flights = 23;
    state.wallet = 1840; state.upgrades = { engine: 2, tank: 1, flaps: 1 };
    return;
  }
  if (n === 4) {
    state.earned = new Set(['first','rings','drop','photo','grease','night']);
    state.best = 8420; state.flights = 23;
    state.log = ['Olden→Tromvik · S · 8,420 pts', 'Geiranger→Olden · A · 6,910 pts', 'Vikoy→Hamaroy · B · 4,380 pts', 'Brattvik→Sundal · A · 2,960 pts'];
    const f = newFlight(plane(), route());
    Object.assign(f, { rings: 12, drops: 4, photos: 3, score: 4380, time: 318, fuel: 0.31, sinkAtTouch: 0.9, touchdownSpeed: 96, beatGhost: true });
    f.ghost = makeGhost(route()); f.ghost.finished = false;
    state.wallet = 1840; state.upgrades = { engine: 2, tank: 1, flaps: 1 };
    state.flight = f;
    state.result = { f, route: route(), plane: plane(), grade: 'S', bonus: 818, total: 8420, krEarned: 1470, walletAfter: 3310,
      unlocked: [ACHIEVEMENTS.find(a => a.id === 'night'), ACHIEVEMENTS.find(a => a.id === 'grease')] };
    state.screen = 'results'; return;
  }
  const f = newFlight(plane(), route());
  if (n === 1) {
    const ring = state.world.objectives.find(o => o.kind === 'ring');
    Object.assign(f, { z: ring.z - 1250, x: ring.x - 170, alt: ring.alt + 36, bank: 0.34, pitch: 0.06,
      speed: 151, throttle: 0.78, fuel: 0.74, rings: 5, drops: 2, photos: 1, parcels: 3, score: 1860, time: 132, vspeed: 2.4, gear: false });
    state.world.objectives.forEach((o, i) => { if (i < 7 && o.z < f.z) o.done = true; });
    f.manifest = f.manifest.slice(0, 3);
    f.ghost = makeGhost(route());
    f.ghost.z = f.z + 1450; f.ghost.x = channelCentre(f.ghost.z) + 240; f.ghost.alt = f.alt + 60;
    f.weatherNext = { kind: 'aurora', inSec: 18 }; f.weatherActive = '';
    state.radio = makeRadio();
    pushRadio(state.radio, 'met', 'Tromvik met: aurora surge building overhead, about 18 seconds');
    pushRadio(state.radio, 'tower', `Tower: ${f.ghost.name} is 145 m up the fjord - P2, chase the beacon`);
    toast('Ring clean +180 — next beacon ahead');
  } else if (n === 3) {
    Object.assign(f, { z: WORLD.stripZ - 2300, x: channelCentre(WORLD.stripZ) - 90, alt: 168, bank: -0.12, pitch: -0.1,
      speed: 104, throttle: 0.34, fuel: 0.28, rings: 11, drops: 4, photos: 3, parcels: 1, score: 4380, time: 326,
      vspeed: -3.1, gear: true, flaps: 2, warning: '' });
    state.world.objectives.forEach(o => { o.done = true; });
    f.manifest = f.manifest.slice(0, 1);
    f.ghost = makeGhost(route());
    f.ghost.z = f.z - 2100; f.ghost.x = channelCentre(f.ghost.z) - 300; f.ghost.alt = 320;
    f.weatherActive = 'shear'; f.weatherLeft = 21; f.windX = 24;
    state.radio = makeRadio();
    pushRadio(state.radio, 'met', 'Tromvik met: wind shifted - crab into it on final');
    pushRadio(state.radio, 'tower', 'Tromvik tower: cleared to land, strip lights full bright');
    toast('Tromvik tower: cleared to land, wind 24 kt');
  }
  state.flight = f; state.screen = 'flight'; state.shotMode = true;
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(Math.min(4, Math.max(1, +shot || 1)));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'flight' || state.screen === 'pause') {
    const f = state.flight;
    if (state.screen === 'flight' && !state.shotMode) {
      stepFlight(f, plane(), route(), state.world, readInput(), dt);
      for (const ev of f.events) {
        if (ev.type.startsWith('wx-') || ev.type.startsWith('ghost-')) {
          pushRadio(state.radio, 'tower', ev.text);
          if (ev.type === 'wx-active') toast(ev.text);
        } else toast(ev.text);
        if (ev.type === 'ring') audio.chime(); else if (ev.type === 'miss') audio.warn();
      }
      for (const call of towerMilestones(f, route(), state.towerFlags)) pushRadio(state.radio, 'tower', call);
      audio.setFlight(f.throttle, f.speed, true);
      if (f.warning && Math.floor(now / 900) !== Math.floor((now - dt * 1000) / 900)) audio.warn();
      if (f.finished) finishFlight();
    }
    if (state.screen !== 'results') {
      drawScene(ctx, f, state.world, plane(), paint(), t, state.quality);
      const tutorial = !state.shotMode && f.time < 26 ? TUTORIAL[Math.floor(f.time / 6.5) % TUTORIAL.length]
        : state.shotMode && f.z > WORLD.stripZ - 4000 ? 'Gear down · flaps landing · 104 km/h — flare over the threshold'
        : state.shotMode ? TUTORIAL[2] : '';
      drawHUD(ctx, f, state.world, plane(), route(), { toast: now < state.toastUntil || state.shotMode ? state.toast : '', tutorial, radio: state.radio });
      if (state.screen === 'pause') drawPause(ctx, state);
    }
  }
  if (state.screen === 'menu' || state.screen === 'hangar' || state.screen === 'log') {
    const f = backdropFlight(t);
    drawScene(ctx, f, backdropWorld(), plane(), paint(), t, state.quality);
    ctx.fillStyle = 'rgba(4,10,22,.52)'; ctx.fillRect(0, 0, W, H);
    if (state.screen === 'menu') drawMenu(ctx, state, t);
    else if (state.screen === 'hangar') drawHangar(ctx, state, t);
    else drawLogScreen(ctx, state);
  }
  if (state.screen === 'results') {
    const f = backdropFlight(t);
    drawScene(ctx, f, backdropWorld(), plane(), paint(), t, state.quality);
    ctx.fillStyle = 'rgba(4,10,22,.45)'; ctx.fillRect(0, 0, W, H);
    drawResults(ctx, state, state.result);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
