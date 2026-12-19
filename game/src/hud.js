// Cockpit HUD: tapes, attitude ball, compass, minimap, objective card and warnings.
import { W, H, roundRect } from './render.js';
import { WORLD, channelCentre } from './world.js';
import { fmtTime } from './data.js';
import { weatherLine, raceState, radioLines, cargoKg, stallPenalty } from './systems.js';
import { clamp } from './flight.js';

const INK = '#eaf4ff', DIM = '#9db8d2', GOLD = '#ffd166', TEAL = '#57e6c9';
export function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(6,16,32,${alpha})`; roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(140,190,235,.35)'; ctx.lineWidth = 1.4; ctx.stroke();
}
export function drawHUD(ctx, f, world, plane, route, opts = {}) {
  drawCompass(ctx, f);
  drawTape(ctx, 26, 172, 'SPD', Math.round(f.speed), 'km/h', plane.stall, plane.maxSpeed);
  drawTape(ctx, W - 126, 172, 'ALT', Math.round(f.alt), 'm', 0, 1600);
  drawAttitude(ctx, f, 112, 630, 68);
  drawEngine(ctx, f, plane, 196, 578);
  drawWeatherCard(ctx, f, route);
  drawRadioStrip(ctx, opts.radio);
  if (f.weatherActive === 'snow') drawSnowVeil(ctx, f);
  drawMinimap(ctx, f, world, W - 246, 540, 220, 214);
  drawObjectiveCard(ctx, f, world, route);
  if (f.warning) {
    ctx.font = '800 25px Georgia'; const w = ctx.measureText(f.warning).width + 44;
    ctx.fillStyle = 'rgba(120,18,12,.88)'; roundRect(ctx, W / 2 - w / 2, 112, w, 42, 12); ctx.fill();
    ctx.fillStyle = '#ffe2dc'; ctx.textAlign = 'center'; ctx.fillText(`⚠ ${f.warning}`, W / 2, 141);
  }
  if (opts.toast) {
    ctx.font = '700 21px Georgia'; const w = ctx.measureText(opts.toast).width + 42;
    ctx.fillStyle = 'rgba(8,42,36,.9)'; roundRect(ctx, W / 2 - w / 2, 164, w, 40, 20); ctx.fill();
    ctx.strokeStyle = TEAL; ctx.stroke();
    ctx.fillStyle = '#d9fff4'; ctx.textAlign = 'center'; ctx.fillText(opts.toast, W / 2, 192);
  }
  if (opts.tutorial) {
    panel(ctx, W / 2 - 350, H - 44, 700, 38, 0.66);
    ctx.font = '600 15.5px Georgia'; ctx.fillStyle = INK; ctx.textAlign = 'center';
    ctx.fillText(opts.tutorial, W / 2, H - 20);
  }
}
function drawCompass(ctx, f) {
  panel(ctx, W / 2 - 270, 18, 540, 58);
  const heading = ((f.heading * 180 / Math.PI) % 360 + 360) % 360;
  ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - 258, 24, 516, 46); ctx.clip();
  ctx.font = '700 17px Georgia'; ctx.textAlign = 'center';
  for (let d = -90; d <= 90; d += 15) {
    const deg = Math.round((heading + d) / 15) * 15, x = W / 2 + (deg - heading) * 2.9;
    const norm = ((deg % 360) + 360) % 360;
    const labelText = norm === 0 ? 'N' : norm === 90 ? 'E' : norm === 180 ? 'S' : norm === 270 ? 'W' : String(norm).padStart(3, '0');
    ctx.fillStyle = norm % 90 === 0 ? GOLD : DIM; ctx.fillText(labelText, x, 50);
    ctx.fillRect(x - 1, 56, 2, 10);
  }
  ctx.restore();
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(W / 2 - 9, 18); ctx.lineTo(W / 2 + 9, 18); ctx.lineTo(W / 2, 32); ctx.closePath(); ctx.fill();
  ctx.font = '800 19px Georgia'; ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText(`${String(Math.round(heading)).padStart(3, '0')}°`, W / 2, 72);
}
function drawTape(ctx, x, y, title, value, unit, dangerBelow, max) {
  panel(ctx, x, y, 100, 330);
  ctx.font = '800 15px Georgia'; ctx.fillStyle = DIM; ctx.textAlign = 'center'; ctx.fillText(title, x + 50, y + 26);
  const mid = y + 175, step = title === 'SPD' ? 20 : 100, px = title === 'SPD' ? 2.1 : 0.42;
  ctx.save(); ctx.beginPath(); ctx.rect(x + 6, y + 36, 88, 278); ctx.clip();
  ctx.font = '600 14px Georgia';
  for (let v = Math.floor((value - 160) / step) * step; v < value + 220; v += step) {
    if (v < 0) continue; const yy = mid - (v - value) * px;
    ctx.fillStyle = v < dangerBelow ? '#ff7a6b' : DIM; ctx.textAlign = 'right';
    ctx.fillText(String(v), x + 72, yy + 5); ctx.fillRect(x + 78, yy - 1, 12, 2);
  }
  ctx.restore();
  ctx.fillStyle = value < dangerBelow ? '#8c1d12' : '#123a5e';
  roundRect(ctx, x + 8, mid - 24, 84, 48, 9); ctx.fill(); ctx.strokeStyle = GOLD; ctx.stroke();
  ctx.font = '800 27px Georgia'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(String(value), x + 50, mid + 4);
  ctx.font = '600 12px Georgia'; ctx.fillStyle = DIM; ctx.fillText(unit, x + 50, mid + 20);
  const frac = clamp(value / max, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(x + 14, y + 292, 72, 7);
  ctx.fillStyle = value < dangerBelow ? '#ff5a4e' : TEAL; ctx.fillRect(x + 14, y + 292, 72 * frac, 7);
}
function drawAttitude(ctx, f, cx, cy, r) {
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-f.bank); ctx.translate(0, f.pitch * 130);
  ctx.fillStyle = '#2e6ea8'; ctx.fillRect(-r * 1.6, -r * 1.8, r * 3.2, r * 1.8);
  ctx.fillStyle = '#6b4a2c'; ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.8);
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-r * 1.6, 0); ctx.lineTo(r * 1.6, 0); ctx.stroke();
  ctx.lineWidth = 1.6; ctx.font = '700 12px Georgia'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  for (const d of [-20, -10, 10, 20]) { const y = -d * 2.6, w = Math.abs(d) === 20 ? 34 : 22;
    ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(w, y); ctx.stroke(); ctx.fillText(String(Math.abs(d)), w + 15, y + 4); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(170,210,245,.7)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4.5; ctx.beginPath();
  ctx.moveTo(cx - 46, cy); ctx.lineTo(cx - 14, cy); ctx.lineTo(cx - 14, cy + 10);
  ctx.moveTo(cx + 46, cy); ctx.lineTo(cx + 14, cy); ctx.lineTo(cx + 14, cy + 10); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, 7); ctx.fill();
  ctx.font = '700 13px Georgia'; ctx.fillStyle = DIM; ctx.textAlign = 'center'; ctx.fillText('ATTITUDE', cx, cy + r + 20);
}
function drawEngine(ctx, f, plane, x, y) {
  panel(ctx, x, y, 300, 176);
  ctx.font = '800 14px Georgia'; ctx.fillStyle = DIM; ctx.textAlign = 'left';
  ctx.fillText('ENGINE - FUEL - CONFIG', x + 16, y + 24);
  bar(ctx, x + 16, y + 36, 268, 'THR', f.throttle, GOLD, `${Math.round(f.throttle * 100)}%`);
  bar(ctx, x + 16, y + 66, 268, 'FUEL', f.fuel, f.fuel < 0.14 ? '#ff5a4e' : TEAL, `${Math.round(f.fuel * plane.fuel)} L`);
  const flapWord = ['UP', 'T/O', 'LAND'][f.flaps] || 'UP';
  const rows = [
    [`V/S ${f.vspeed >= 0 ? '+' : ''}${f.vspeed.toFixed(1)} m/s`, f.vspeed < -6 ? '#ff7a6b' : INK],
    [`FLAPS ${f.flaps} ${flapWord}`, f.flaps ? GOLD : DIM],
    [`GEAR ${f.gear ? 'DOWN' : 'UP'}`, f.gear ? TEAL : DIM],
    [`WIND ${Math.round(f.windX)} kt`, Math.abs(f.windX) > 18 ? '#ffb37a' : DIM],
  ];
  ctx.font = '700 16px Georgia'; ctx.textAlign = 'left';
  rows.forEach(([txt, col], i) => {
    ctx.fillStyle = col;
    ctx.fillText(txt, x + 16 + (i % 2) * 148, y + 114 + Math.floor(i / 2) * 27);
  });
  const kg = cargoKg(f), pen = stallPenalty(f, plane);
  ctx.font = '700 15px Georgia';
  ctx.fillStyle = kg > plane.cargo ? '#ff7a6b' : '#c4d9ee';
  ctx.fillText(`CARGO ${kg} / ${plane.cargo} kg - ${f.parcels} parcels`, x + 16, y + 166);
  ctx.textAlign = 'right'; ctx.fillStyle = pen > 4 ? '#ffb37a' : DIM;
  ctx.fillText(`stall +${pen}`, x + 284, y + 166); ctx.textAlign = 'left';
}
function bar(ctx, x, y, w, labelText, frac, col, val) {
  ctx.font = '700 13px Georgia'; ctx.fillStyle = DIM; ctx.textAlign = 'left'; ctx.fillText(labelText, x, y + 13);
  ctx.fillStyle = 'rgba(255,255,255,.13)'; roundRect(ctx, x + 48, y, w - 48, 15, 7); ctx.fill();
  ctx.fillStyle = col; if (frac > 0.01) { roundRect(ctx, x + 48, y, (w - 48) * clamp(frac, 0, 1), 15, 7); ctx.fill(); }
  ctx.fillStyle = INK; ctx.textAlign = 'right'; ctx.fillText(val, x + w, y + 13);
}
function drawMinimap(ctx, f, world, x, y, w, h) {
  panel(ctx, x, y, w, h, 0.78);
  ctx.font = '800 13px Georgia'; ctx.fillStyle = DIM; ctx.textAlign = 'left'; ctx.fillText('FJORD CHART', x + 14, y + 22);
  const mapX = v => x + w / 2 + v / 3600 * (w / 2 - 14);
  const mapY = z => y + h - 16 - (z / WORLD.length) * (h - 52);
  ctx.strokeStyle = 'rgba(90,170,230,.75)'; ctx.lineWidth = 13; ctx.beginPath();
  for (let z = 0; z <= WORLD.length; z += 1200) { const px = mapX(channelCentre(z)), py = mapY(z); z === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
  ctx.stroke();
  for (const isl of world.islands) { ctx.fillStyle = 'rgba(70,130,90,.8)'; ctx.beginPath(); ctx.ellipse(mapX(isl.x), mapY(isl.z), clamp(isl.r / 90, 3, 13), clamp(isl.r / 150, 2, 8), 0, 0, 7); ctx.fill(); }
  for (const o of world.objectives) {
    ctx.fillStyle = o.done ? TEAL : o.missed ? '#667' : o.kind === 'ring' ? GOLD : o.kind === 'drop' ? TEAL : '#c9a7ff';
    ctx.beginPath(); ctx.arc(mapX(o.x), mapY(o.z), o.done || o.missed ? 3 : 5, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.fillRect(mapX(channelCentre(WORLD.stripZ)) - 9, mapY(WORLD.stripZ) - 3, 18, 6);
  if (f.ghost && !f.ghost.finished) {
    ctx.strokeStyle = 'rgba(255,179,122,.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mapX(f.ghost.x), mapY(f.ghost.z), 6, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,179,122,.9)'; ctx.font = '700 10px Georgia'; ctx.textAlign = 'right';
    ctx.fillText('GHOST', mapX(f.ghost.x) - 9, mapY(f.ghost.z) + 3); ctx.textAlign = 'left';
  }
  ctx.save(); ctx.translate(mapX(f.x), mapY(f.z)); ctx.rotate(f.heading);
  ctx.fillStyle = '#ffdf6b'; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.font = '600 12px Georgia'; ctx.fillStyle = DIM; ctx.fillText(`${world.route.from} → ${world.route.to}`, x + 14, y + h - 8);
}
function drawObjectiveCard(ctx, f, world, route) {
  panel(ctx, 26, 18, 330, 146);
  ctx.textAlign = 'left';
  ctx.font = '800 19px Georgia'; ctx.fillStyle = GOLD; ctx.fillText(`✉ ${route.name}`, 44, 48);
  ctx.font = '600 15.5px Georgia'; ctx.fillStyle = INK;
  ctx.fillText(`◎ ${f.rings}/${route.rings}   ▣ ${f.drops}/${route.drops}   ◉ ${f.photos}/${route.photos}   parcels ${f.parcels}`, 44, 76);
  const next = world.objectives.find(o => !o.done && !o.missed);
  ctx.fillStyle = TEAL;
  ctx.fillText(next ? `Next: ${next.label} · ${Math.max(0, Math.round((next.z - f.z) / 10))} m` : `Next: land at ${route.to}`, 44, 102);
  ctx.fillStyle = DIM; ctx.fillText(`⏱ ${fmtTime(f.time)} / par ${fmtTime(route.par)}`, 44, 126);
  drawRaceBar(ctx, f, 44, 138, 294);
  panel(ctx, W - 356, 18, 330, 76);
  ctx.textAlign = 'right'; ctx.font = '800 30px Georgia'; ctx.fillStyle = '#fff';
  ctx.fillText(`${f.score.toLocaleString()} pts`, W - 46, 54);
  ctx.font = '600 15px Georgia'; ctx.fillStyle = DIM;
  ctx.fillText(`reward ${route.reward} kr · ${route.weather}`, W - 46, 80);
}

// Race strip: you (gold) against the ghost courier (orange) down the fjord.
function drawRaceBar(ctx, f, x, y, w) {
  const race = raceState(f);
  ctx.font = '700 13px Georgia'; ctx.textAlign = 'left';
  if (!race) { ctx.fillStyle = DIM; ctx.fillText('GHOST RACE - warming up', x, y + 4); return; }
  ctx.fillStyle = race.position === 1 ? GOLD : '#ffb37a';
  ctx.fillText(`RACE ${race.label}`, x, y + 4);
  const barY = y + 12;
  ctx.fillStyle = 'rgba(255,255,255,.13)'; roundRect(ctx, x, barY, w, 7, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,209,102,.55)'; roundRect(ctx, x, barY, Math.max(7, w * race.youFrac), 7, 3); ctx.fill();
  const gx = x + w * race.ghostFrac, yx = x + w * race.youFrac;
  ctx.fillStyle = '#ffb37a'; ctx.beginPath(); ctx.arc(gx, barY + 3.5, 6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2a1d05'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(yx, barY + 3.5, 6, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = DIM; ctx.font = '600 11px Georgia'; ctx.textAlign = 'right';
  ctx.fillText('gold you - orange ghost', x + w, y + 4); ctx.textAlign = 'left';
}
// Weather card under the score: what is coming, and when.
function drawWeatherCard(ctx, f, route) {
  const line = weatherLine(f, route);
  panel(ctx, W - 356, 102, 330, 60, f.weatherActive ? 0.88 : 0.72);
  if (f.weatherActive) { ctx.strokeStyle = line.colour; ctx.lineWidth = 2; roundRect(ctx, W - 356, 102, 330, 60, 14); ctx.stroke(); }
  ctx.textAlign = 'left';
  ctx.font = '800 16px Georgia'; ctx.fillStyle = line.colour;
  ctx.fillText(line.head, W - 338, 128);
  ctx.font = '600 14.5px Georgia'; ctx.fillStyle = INK;
  ctx.fillText(line.body, W - 338, 151);
  ctx.textAlign = 'right'; ctx.font = '700 13px Georgia'; ctx.fillStyle = DIM;
  ctx.fillText('MET 121.5', W - 44, 128); ctx.textAlign = 'left';
}
// Tower radio strip: last two calls, newest lit.
function drawRadioStrip(ctx, radio) {
  const lines = radioLines(radio);
  if (!lines.length) return;
  panel(ctx, 26, 506, 470, 54, 0.78);
  ctx.textAlign = 'right';
  ctx.font = '800 11.5px Georgia'; ctx.fillStyle = TEAL;
  ctx.fillText('RADIO 118.7', 480, 524);
  ctx.textAlign = 'left';
  lines.forEach((call, i) => {
    const newest = i === lines.length - 1;
    ctx.font = `${newest ? '700' : '600'} 14px Georgia`;
    ctx.fillStyle = newest ? INK : DIM;
    let text = call.text;
    while (ctx.measureText(text).width > 348 && text.length > 8) text = text.slice(0, -2);
    if (text !== call.text) text = text.trimEnd() + '...';
    ctx.fillText(text, 42, lines.length === 1 ? 540 : 528 + i * 21);
  });
}
// Snow squall veil: streaking flakes and a milk-glass wash over the view.
function drawSnowVeil(ctx, f) {
  ctx.fillStyle = 'rgba(205,228,248,.13)'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(240,250,255,.75)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const seed = i * 137.5;
    const x = ((seed * 7.3 + f.time * (260 + (i % 5) * 60)) % (W + 80)) - 40;
    const y = ((seed * 3.1 + f.time * (190 + (i % 7) * 34)) % (H + 60)) - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - 13, y + 7);
  }
  ctx.stroke();
  const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.78);
  grad.addColorStop(0, 'rgba(220,238,255,0)'); grad.addColorStop(1, 'rgba(220,238,255,.34)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
}
