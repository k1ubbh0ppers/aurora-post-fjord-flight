// Living systems layered on the flight model: shifting weather events with a
// forecast, a ghost courier racing the same route, a weighed cargo manifest,
// and the tower radio queue. Everything here is deterministic per route seed,
// so a replayed route throws the same weather at the same minute.
import { mulberry, fmtTime } from './data.js';
import { WORLD, channelCentre } from './world.js';

export const WEATHER_KINDS = {
  snow: {
    name: 'SNOW SQUALL', short: 'SNOW', colour: '#cfe8ff',
    forecast: 'snow squall crossing the channel',
    active: 'in the squall — turbulence, watch the tapes',
    gustMul: 2.3, dragAdd: 0.1, windShift: 5,
  },
  aurora: {
    name: 'AURORA SURGE', short: 'AURORA', colour: '#8dff9a',
    forecast: 'aurora surge building overhead',
    active: 'aurora surge — survey frames pay double',
    gustMul: 0.7, dragAdd: 0, windShift: -3,
  },
  shear: {
    name: 'CROSSWIND SHIFT', short: 'SHEAR', colour: '#ffb37a',
    forecast: 'crosswind veering hard off the ridge',
    active: 'wind shifted — crab into it on final',
    gustMul: 1.5, dragAdd: 0.04, windShift: 14,
  },
};

// Build the event timetable for one flight: first event a little way in,
// then a fresh one roughly every minute, forecast 22 s before it lands.
export function makeWeatherPlan(route) {
  const rnd = mulberry(route.seed * 31 + 977);
  const order = ['snow', 'aurora', 'shear', 'aurora', 'snow', 'shear'];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const plan = [];
  let at = 42 + rnd() * 26;
  for (const kind of order) {
    const dur = 24 + rnd() * 14;
    plan.push({ kind, forecastAt: at - 22, startsAt: at, endsAt: at + dur, announced: false, started: false });
    at += dur + 38 + rnd() * 30;
    if (at > route.par + 90) break;
  }
  return plan;
}

// Advance the weather clock. Returns radio-worthy transitions as events so
// main.js can announce them; mutates f.windX / f.gustMul for stepFlight.
export function stepWeather(f, route, dt) {
  const events = [];
  if (!f.weatherPlan) f.weatherPlan = makeWeatherPlan(route);
  let active = null, next = null;
  for (const ev of f.weatherPlan) {
    if (f.time >= ev.forecastAt && f.time < ev.startsAt && !next) next = ev;
    if (f.time >= ev.startsAt && f.time < ev.endsAt) active = ev;
    if (!ev.announced && f.time >= ev.forecastAt) {
      ev.announced = true;
      events.push({ type: 'wx-forecast', kind: ev.kind,
        text: `${route.to} met: ${WEATHER_KINDS[ev.kind].forecast}, about ${Math.round(ev.startsAt - f.time)} seconds` });
    }
    if (!ev.started && f.time >= ev.startsAt) {
      ev.started = true;
      events.push({ type: 'wx-active', kind: ev.kind,
        text: `${route.to} met: ${WEATHER_KINDS[ev.kind].active}` });
    }
  }
  const was = f.weatherActive;
  f.weatherActive = active ? active.kind : '';
  f.weatherNext = next ? { kind: next.kind, inSec: Math.max(0, next.startsAt - f.time) } : null;
  f.weatherLeft = active ? Math.max(0, active.endsAt - f.time) : 0;
  const spec = active ? WEATHER_KINDS[active.kind] : null;
  f.gustMul = spec ? spec.gustMul : 1;
  f.wxDrag = spec ? spec.dragAdd : 0;
  const targetWind = route.wind + (spec ? spec.windShift : 0);
  f.windX += (targetWind - f.windX) * Math.min(1, dt * 0.35);
  if (f.weatherActive === 'aurora') {
    f.auroraBonus = (f.auroraBonus || 0) + dt * 3;
    if (Math.floor(f.auroraBonus) > (f.auroraBanked || 0)) {
      f.score += Math.floor(f.auroraBonus) - (f.auroraBanked || 0);
      f.auroraBanked = Math.floor(f.auroraBonus);
    }
  }
  if (was && !f.weatherActive) {
    events.push({ type: 'wx-clear', kind: was, text: `${route.to} met: ${WEATHER_KINDS[was].short.toLowerCase()} passing, channel clearing` });
  }
  return events;
}

export function weatherLine(f, route) {
  if (f.weatherActive) {
    const spec = WEATHER_KINDS[f.weatherActive];
    return { head: `WX ${spec.name}`, body: `${fmtTime(f.weatherLeft)} left · wind ${Math.round(f.windX)} kt`, colour: spec.colour };
  }
  if (f.weatherNext) {
    const spec = WEATHER_KINDS[f.weatherNext.kind];
    return { head: `WX FORECAST ${spec.short}`, body: `in ${fmtTime(f.weatherNext.inSec)} · now ${route.weather.split('·')[0].trim().toLowerCase()}`, colour: spec.colour };
  }
  return { head: 'WX STEADY', body: `${route.weather.toLowerCase()} · wind ${Math.round(f.windX)} kt`, colour: '#9db8d2' };
}

// --- Ghost courier -------------------------------------------------------
// Last season's best post pilot flies the same channel at a par-beating
// pace. The ghost never crashes; beating it to the strip pays a bonus.
const GHOST_NAMES = ['Ingrid Voss', 'Petter Lund', 'Sigrid Aas', 'Ole Brandt', 'Maren Solberg'];
export function makeGhost(route) {
  const rnd = mulberry(route.seed * 57 + 13);
  return {
    name: GHOST_NAMES[Math.floor(rnd() * GHOST_NAMES.length)],
    z: 400, x: channelCentre(400), alt: 420,
    pace: 112 + route.diff * 7 + rnd() * 16, // world m/s, tuned to a flown cruise
    wobble: rnd() * 6.28, finished: false, finishTime: 0,
  };
}
export function stepGhost(f, route, dt) {
  if (!f.ghost) f.ghost = makeGhost(route);
  const g = f.ghost;
  if (g.finished) return [];
  const events = [];
  const wasAhead = g.z > f.z;
  // Gentle rubber-banding keeps the race honest without teleporting:
  // far behind, the ghost eases off a touch; far ahead, it presses on.
  const gap = g.z - f.z;
  const press = gap < -2600 ? 0.9 : gap > 2600 ? 1.06 : 1;
  g.z += g.pace * press * dt * (1 + Math.sin(f.time * 0.23 + g.wobble) * 0.05);
  g.x = channelCentre(g.z) + Math.sin(g.z / 1700 + g.wobble) * 380;
  g.alt = 430 + Math.sin(g.z / 2400 + g.wobble) * 170;
  if (g.z >= WORLD.stripZ) {
    g.z = WORLD.stripZ; g.finished = true; g.finishTime = f.time;
    events.push({ type: 'ghost-done', text: `Tower: ghost ${g.name} is down at ${route.to} in ${fmtTime(g.finishTime)}` });
  } else if (wasAhead !== (g.z > f.z) && f.time > 12) {
    events.push({ type: 'ghost-pass', text: g.z > f.z
      ? `Tower: ${g.name} just slipped past you — P2, chase the beacon`
      : `Tower: you are past ${g.name} — P1, hold the line` });
  }
  return events;
}
export function raceState(f) {
  const g = f.ghost;
  if (!g) return null;
  const delta = Math.round((f.z - g.z) / 10);
  return {
    name: g.name, delta,
    position: f.z >= g.z ? 1 : 2,
    label: g.finished ? `ghost home ${fmtTime(g.finishTime)}`
      : delta >= 0 ? `P1 · +${delta} m on ${g.name.split(' ')[0]}`
      : `P2 · ${delta} m to ${g.name.split(' ')[0]}`,
    youFrac: Math.min(1, Math.max(0, f.z / WORLD.stripZ)),
    ghostFrac: Math.min(1, Math.max(0, g.z / WORLD.stripZ)),
  };
}

// --- Cargo manifest ------------------------------------------------------
// Every parcel is weighed at the dock. A heavy rack raises the stall speed,
// dulls the climb and drinks fuel; each drop lightens the aeroplane.
const PARCEL_GOODS = ['medicine', 'lamp oil', 'wool socks', 'coffee', 'letters', 'batteries',
  'cheese wheel', 'fishing line', 'school books', 'radio valves', 'dried cod', 'birthday cake'];
export function makeManifest(route) {
  const rnd = mulberry(route.seed * 91 + 7);
  const items = [];
  for (let i = 0; i < route.drops + 1; i++) {
    items.push({
      goods: PARCEL_GOODS[Math.floor(rnd() * PARCEL_GOODS.length)],
      kg: Math.round(9 + rnd() * 21),
      fragile: rnd() < 0.3,
    });
  }
  return items;
}
export function cargoKg(f) {
  return (f.manifest || []).reduce((sum, item) => sum + item.kg, 0);
}
export function cargoRatio(f, plane) {
  return Math.min(1.4, cargoKg(f) / Math.max(1, plane.cargo));
}
export function stallPenalty(f, plane) {
  return Math.round(plane.stall * cargoRatio(f, plane) * 0.16);
}
export function dropHeaviest(f) {
  if (!f.manifest || !f.manifest.length) return null;
  let idx = 0;
  f.manifest.forEach((item, i) => { if (item.kg > f.manifest[idx].kg) idx = i; });
  return f.manifest.splice(idx, 1)[0];
}

// --- Tower radio ---------------------------------------------------------
// A small queue of tower / met / company calls. New calls pre-empt the
// display; the last two stay on the strip so nothing is missed.
export function makeRadio() {
  return { log: [], seq: 0 };
}
export function pushRadio(radio, from, text) {
  if (!radio) return;
  const last = radio.log[radio.log.length - 1];
  if (last && last.text === text) return;
  radio.log.push({ from, text, seq: radio.seq++ });
  if (radio.log.length > 24) radio.log.splice(0, radio.log.length - 24);
}
export function radioLines(radio) {
  if (!radio || !radio.log.length) return [];
  return radio.log.slice(-2);
}

// Milestone calls the tower makes without being asked.
export function towerMilestones(f, route, flags) {
  const calls = [];
  const frac = f.z / WORLD.stripZ;
  if (!flags.half && frac > 0.5) {
    flags.half = true;
    calls.push(`${route.to} tower: halfway down the fjord, strip lights are on for you`);
  }
  if (!flags.final && f.z > WORLD.stripZ - 5200) {
    flags.final = true;
    calls.push(`${route.to} tower: final stretch — gear, flaps, mind the crosswind`);
  }
  if (!flags.lowFuel && f.fuel < 0.16) {
    flags.lowFuel = true;
    calls.push(`Company: fuel state noted, the strip kettle is on — bring her home`);
  }
  if (!flags.heavy && cargoKg(f) > 0 && f.stalled) {
    flags.heavy = true;
    calls.push(`Company: that rack is heavy tonight — nose down, let her breathe`);
  }
  return calls;
}
