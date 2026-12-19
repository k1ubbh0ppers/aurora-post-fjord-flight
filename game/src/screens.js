// Menu screens: title and route board, hangar, pause/settings, results with log and honours.
import { W, H, roundRect, drawPlane } from './render.js';
import { panel } from './hud.js';
import { REGIONS, ROUTES, PLANES, PAINTS, ACHIEVEMENTS, TUTORIAL, UPGRADES, upgradeCost, fmtTime } from './data.js';

export const buttons = [];
function button(ctx, id, x, y, w, h, text, opts = {}) {
  buttons.push({ id, x, y, w, h });
  ctx.fillStyle = opts.hot ? 'rgba(255,209,102,.94)' : 'rgba(14,38,66,.9)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = opts.hot ? '#fff2c8' : 'rgba(140,190,235,.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.font = `800 ${opts.size || 18}px Georgia`; ctx.fillStyle = opts.hot ? '#2a1d05' : '#eaf4ff';
  ctx.textAlign = 'center'; ctx.fillText(text, x + w / 2, y + h / 2 + 6);
}
function titleBlock(ctx, sub) {
  ctx.textAlign = 'center';
  ctx.font = '800 64px Georgia'; ctx.fillStyle = '#f4f9ff';
  ctx.shadowColor = 'rgba(87,230,201,.65)'; ctx.shadowBlur = 26;
  ctx.fillText('AURORA POST', W / 2, 88); ctx.shadowBlur = 0;
  ctx.font = 'italic 600 25px Georgia'; ctx.fillStyle = '#ffd166';
  ctx.fillText('— Fjord Mail Run —', W / 2, 124);
  ctx.font = '600 16.5px Georgia'; ctx.fillStyle = '#c4d9ee'; ctx.fillText(sub, W / 2, 152);
}
export function drawMenu(ctx, state, t) {
  buttons.length = 0;
  titleBlock(ctx, 'Fly the night mail through aurora, rings and harbour weather · 8 routes · 5 aircraft · one lit strip home');
  // Route board, two columns of four.
  ROUTES.forEach((r, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 52 + col * 512, y = 176 + row * 108, w = 492, h = 96;
    const sel = state.routeIndex === i;
    panel(ctx, x, y, w, h, sel ? 0.92 : 0.74);
    if (sel) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 14); ctx.stroke(); }
    buttons.push({ id: `route:${i}`, x, y, w, h });
    const region = REGIONS[r.region];
    ctx.textAlign = 'left';
    ctx.font = '800 20px Georgia'; ctx.fillStyle = sel ? '#ffd166' : '#eef6ff';
    ctx.fillText(`${r.name}`, x + 18, y + 30);
    ctx.font = '700 14px Georgia'; ctx.fillStyle = region.hue;
    ctx.fillText(region.name.toUpperCase(), x + w - 150, y + 30);
    ctx.font = '600 15px Georgia'; ctx.fillStyle = '#c4d9ee';
    ctx.fillText(`${r.from} → ${r.to} · ${r.km} km · ◎${r.rings} ▣${r.drops} ◉${r.photos}`, x + 18, y + 56);
    ctx.fillText(`${r.weather} · strip ${r.strip} m`, x + 18, y + 79);
    ctx.textAlign = 'right'; ctx.font = '800 18px Georgia'; ctx.fillStyle = '#57e6c9';
    ctx.fillText(`${r.reward} kr`, x + w - 18, y + 79);
    ctx.textAlign = 'left'; ctx.font = '15px Georgia'; ctx.fillStyle = '#ffd166';
    ctx.fillText('●'.repeat(r.diff) + '○'.repeat(5 - r.diff), x + w - 150, y + 56);
  });
  // Right rail: selected aircraft summary + actions.
  const plane = PLANES[state.planeIndex], paint = PAINTS[state.paintIndex];
  panel(ctx, 1080, 176, 152, 420, 0.8);
  ctx.save(); ctx.translate(1156 - W / 2 + 0, 0); ctx.restore();
  ctx.textAlign = 'center'; ctx.font = '800 15px Georgia'; ctx.fillStyle = '#9db8d2'; ctx.fillText('AIRCRAFT', 1156, 204);
  ctx.font = '800 19px Georgia'; ctx.fillStyle = '#fff'; wrapName(ctx, plane.name, 1156, 232);
  ctx.fillStyle = paint.body; ctx.beginPath(); ctx.arc(1128, 286, 17, 0, 7); ctx.fill();
  ctx.fillStyle = paint.trim; ctx.beginPath(); ctx.arc(1184, 286, 17, 0, 7); ctx.fill();
  ctx.font = '600 14px Georgia'; ctx.fillStyle = '#c4d9ee';
  ctx.fillText(paint.name, 1156, 326);
  ctx.fillText(`${plane.cruise} km/h cruise`, 1156, 352);
  ctx.fillText(`${plane.fuel} L · ${plane.cargo} kg`, 1156, 376);
  ctx.fillText(`stall ${plane.stall} km/h`, 1156, 400);
  ctx.font = '800 15px Georgia'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`WALLET ${state.wallet.toLocaleString()} kr`, 1156, 424);
  ctx.font = '700 11px Georgia'; ctx.fillStyle = '#9db8d2';
  ctx.fillText(UPGRADES.map(u => `${u.short}${state.upgrades[u.id] || 0}`).join(' - '), 1156, 444);
  button(ctx, 'daily', 1092, 456, 128, 52, 'DAILY', { size: 17 });
  ctx.font = '600 11.5px Georgia'; ctx.fillStyle = '#57e6c9';
  ctx.fillText(state.daily.twist.name.replace(' contract', ''), 1156, 524);
  ctx.fillText(`${ROUTES[state.daily.routeIndex].from} - ${ROUTES[state.daily.routeIndex].to}`, 1156, 540);
  button(ctx, 'hangar', 1096, 550, 120, 42, 'HANGAR', { size: 15 });
  button(ctx, 'fly', 430, 628, 420, 68, `✈  FLY ${ROUTES[state.routeIndex].name.toUpperCase()}`, { hot: true, size: 21 });
  button(ctx, 'log', 876, 628, 180, 68, 'LOG ✦', { size: 18 });
  panel(ctx, 190, 712, 900, 62, 0.6);
  ctx.font = '600 15.5px Georgia'; ctx.fillStyle = '#dbeafe'; ctx.textAlign = 'center';
  ctx.fillText(TUTORIAL[0] + '   ·   ' + TUTORIAL[1], W / 2, 738);
  ctx.fillText(TUTORIAL[2] + '   ·   ' + TUTORIAL[3], W / 2, 762);
  ctx.textAlign = 'left'; ctx.font = '700 13px Georgia'; ctx.fillStyle = '#57e6c9';
  if (state.best) ctx.fillText(`Best ${state.best.toLocaleString()} pts - ${state.flights} flights logged`, 52, 622);
}
function wrapName(ctx, name, x, y) {
  const words = name.split(' ');
  if (words.length < 2) { ctx.fillText(name, x, y); return; }
  ctx.fillText(words.slice(0, -1).join(' '), x, y); ctx.fillText(words[words.length - 1], x, y + 24);
}
export function drawHangar(ctx, state, t) {
  buttons.length = 0;
  titleBlock(ctx, 'Choose your mailplane and paint — parameters change stall, climb, fuel and cargo for real');
  PLANES.forEach((p, i) => {
    const x = 44 + i * 246, y = 186, w = 228, h = 392, sel = state.planeIndex === i;
    panel(ctx, x, y, w, h, sel ? 0.94 : 0.76);
    if (sel) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 14); ctx.stroke(); }
    buttons.push({ id: `plane:${i}`, x, y, w, h });
    // Mini aeroplane silhouette in its own colours.
    ctx.save(); ctx.translate(x + w / 2, y + 92); ctx.scale(0.34, 0.34);
    drawPlane(ctx, { local: true, bank: 0, pitch: 0, shake: 0, flaps: 0, gear: true, throttle: 0.4 }, p, { body: p.color, trim: p.accent }, t);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.font = '800 19px Georgia'; ctx.fillStyle = sel ? '#ffd166' : '#fff'; ctx.fillText(p.name, x + w / 2, y + 168);
    ctx.font = 'italic 600 13.5px Georgia'; ctx.fillStyle = '#9db8d2'; ctx.fillText(`${p.maker} · ${p.role}`, x + w / 2, y + 190);
    const stats = [['Cruise', p.cruise, 170, 'km/h'], ['Max', p.maxSpeed, 260, 'km/h'], ['Climb', p.climb, 13, 'm/s'], ['Turn', p.turn, 1.4, ''], ['Fuel', p.fuel, 440, 'L'], ['Cargo', p.cargo, 540, 'kg']];
    stats.forEach(([name, v, max, unit], j) => {
      const yy = y + 216 + j * 27;
      ctx.font = '700 13px Georgia'; ctx.fillStyle = '#9db8d2'; ctx.textAlign = 'left'; ctx.fillText(name, x + 16, yy + 4);
      ctx.fillStyle = 'rgba(255,255,255,.13)'; roundRect(ctx, x + 66, yy - 8, 92, 11, 5); ctx.fill();
      ctx.fillStyle = sel ? '#ffd166' : '#57e6c9'; roundRect(ctx, x + 66, yy - 8, 92 * Math.min(1, v / max), 11, 5); ctx.fill();
      ctx.fillStyle = '#eaf4ff'; ctx.textAlign = 'right'; ctx.fillText(`${v}${unit}`, x + w - 12, yy + 4);
    });
    ctx.font = '600 13px Georgia'; ctx.fillStyle = '#c4d9ee'; ctx.textAlign = 'center';
    wrapText(ctx, p.desc, x + w / 2, y + h - 34, w - 28, 16, 2);
  });
  drawUpgradeShop(ctx, state);
  ctx.font = '800 16px Georgia'; ctx.fillStyle = '#9db8d2'; ctx.textAlign = 'left'; ctx.fillText('PAINT SHOP', 52, 622);
  PAINTS.forEach((paint, i) => {
    const x = 52 + i * 150, y = 640, sel = state.paintIndex === i;
    buttons.push({ id: `paint:${i}`, x, y, w: 136, h: 62 });
    ctx.fillStyle = paint.body; roundRect(ctx, x, y, 136, 62, 12); ctx.fill();
    ctx.fillStyle = paint.trim; ctx.fillRect(x, y + 40, 136, 22);
    if (sel) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.4; roundRect(ctx, x, y, 136, 62, 12); ctx.stroke(); }
    ctx.font = '700 13.5px Georgia'; ctx.fillStyle = '#0c1a2e'; ctx.textAlign = 'center'; ctx.fillText(paint.name, x + 68, y + 26);
  });
  button(ctx, 'back', 990, 640, 220, 62, '← ROUTE BOARD');
  button(ctx, 'fly', 990, 716, 220, 56, '✈ FLY NOW', { hot: true });
  ctx.font = '600 15px Georgia'; ctx.fillStyle = '#c4d9ee'; ctx.textAlign = 'left';
  ctx.fillText('Stall speed, climb and drag differ per airframe. The Glasswing pays double for photo points; the Ox hauls but turns like weather.', 52, 748);
}
function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
  const words = text.split(' '); let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxW && line) { ctx.fillText(line, x, y + lines * lh); lines++; line = word; if (lines >= maxLines) return; }
    else line = line ? line + ' ' + word : word;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lh);
}
export function drawPause(ctx, state) {
  buttons.length = 0;
  ctx.fillStyle = 'rgba(3,8,18,.66)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 300, 150, 600, 500, 0.94);
  ctx.textAlign = 'center'; ctx.font = '800 44px Georgia'; ctx.fillStyle = '#fff'; ctx.fillText('PAUSED', W / 2, 222);
  ctx.font = 'italic 600 18px Georgia'; ctx.fillStyle = '#ffd166'; ctx.fillText('The mail waits. The aurora does not.', W / 2, 254);
  const rows = [
    ['volume', `Volume ${Math.round(state.volume * 100)}%`, '−  +'],
    ['quality', `Quality ${state.quality === 1 ? 'High' : 'Low'}`, 'toggle'],
    ['invert', `Invert pitch ${state.invertY ? 'ON' : 'OFF'}`, 'toggle'],
    ['mute', `Sound ${state.muted ? 'muted' : 'on'}`, 'M'],
  ];
  rows.forEach(([id, labelText, hint], i) => {
    const y = 292 + i * 64;
    button(ctx, `set:${id}`, W / 2 - 230, y, 460, 50, `${labelText}    ·    ${hint}`);
  });
  button(ctx, 'resume', W / 2 - 230, 562, 216, 56, '▶ RESUME', { hot: true });
  button(ctx, 'quit', W / 2 + 14, 562, 216, 56, 'ABANDON RUN');
}
export function drawResults(ctx, state, result) {
  buttons.length = 0;
  const { f, route, plane, grade, bonus, total, unlocked } = result;
  panel(ctx, 70, 56, 700, 688, 0.9);
  ctx.textAlign = 'left';
  ctx.font = '800 42px Georgia'; ctx.fillStyle = f.crashed ? '#ff9a8a' : '#fff';
  ctx.fillText(f.crashed ? 'RUN ENDED EARLY' : 'MAIL DELIVERED ✉', 108, 122);
  ctx.font = 'italic 600 20px Georgia'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`${route.name} · ${plane.name} · ${route.from} → ${route.to}`, 108, 156);
  // Grade medallion.
  const gx = 662, gy = 140;
  const med = ctx.createRadialGradient(gx - 18, gy - 18, 8, gx, gy, 76);
  med.addColorStop(0, grade === 'S' ? '#fff3b0' : '#cfe4f5'); med.addColorStop(1, grade === 'S' ? '#d99a16' : '#5b7d9e');
  ctx.fillStyle = med; ctx.beginPath(); ctx.arc(gx, gy, 60, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff8dd'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '800 64px Georgia'; ctx.fillStyle = '#2a1d05'; ctx.textAlign = 'center'; ctx.fillText(grade, gx, gy + 23);
  ctx.font = '700 14px Georgia'; ctx.fillStyle = '#9db8d2'; ctx.fillText('COURIER GRADE', gx, gy + 84);
  const lines = [
    ['Rings threaded', `${f.rings} / ${route.rings}`, f.rings * 180],
    ['Parcels delivered', `${f.drops} / ${route.drops}`, ''],
    ['Survey photos', `${f.photos} / ${route.photos}`, ''],
    ['Flight time', `${fmtTime(f.time)} (par ${fmtTime(route.par)})`, f.time <= route.par ? '+time bonus' : ''],
    ['Touchdown', f.crashed ? '—' : `${f.sinkAtTouch.toFixed(1)} m/s sink · ${Math.round(f.touchdownSpeed)} km/h`, bonus ? `+${bonus}` : ''],
    ['Fuel remaining', `${Math.round(f.fuel * 100)}%`, ''],
    ['Route reward', `${route.reward} kr`, ''],
    ['Ghost race', f.crashed ? '—' : f.beatGhost ? `beat ${f.ghost ? f.ghost.name : 'the ghost'}` : `ghost home first`, f.beatGhost && !f.crashed ? '+350' : ''],
    ['Kroner banked', `+${result.krEarned || 0} kr (wallet ${result.walletAfter ?? ''})`, ''],
  ];
  ctx.textAlign = 'left';
  lines.forEach(([k, v, pts], i) => {
    const y = 250 + i * 38;
    ctx.font = '600 19px Georgia'; ctx.fillStyle = '#9db8d2'; ctx.fillText(k, 108, y);
    ctx.font = '800 20px Georgia'; ctx.fillStyle = '#eef6ff'; ctx.fillText(String(v), 380, y);
    ctx.font = '700 17px Georgia'; ctx.fillStyle = '#57e6c9'; ctx.textAlign = 'right'; ctx.fillText(String(pts), 726, y); ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(140,190,235,.16)'; ctx.beginPath(); ctx.moveTo(108, y + 14); ctx.lineTo(726, y + 14); ctx.stroke();
  });
  ctx.font = '800 34px Georgia'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`TOTAL  ${total.toLocaleString()} pts`, 108, 596);
  if (unlocked.length) {
    ctx.font = '700 17px Georgia'; ctx.fillStyle = '#57e6c9';
    ctx.fillText(`✦ Unlocked: ${unlocked.map(a => a.name).join(' · ')}`, 108, 632);
  }
  button(ctx, 'again', 108, 656, 290, 58, '↻ FLY IT AGAIN', { hot: true });
  button(ctx, 'back', 420, 656, 290, 58, 'ROUTE BOARD');
  drawLogPanel(ctx, state, 806, 56, 404, 688);
}
export function drawLogPanel(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h, 0.9);
  ctx.textAlign = 'left';
  ctx.font = '800 25px Georgia'; ctx.fillStyle = '#fff'; ctx.fillText('✦ Flight log & honours', x + 26, y + 44);
  ctx.font = '600 16px Georgia'; ctx.fillStyle = '#9db8d2';
  ctx.fillText(`${state.flights} flights · best ${state.best.toLocaleString()} pts · ${state.earned.size}/${ACHIEVEMENTS.length} honours`, x + 26, y + 74);
  ACHIEVEMENTS.forEach((a, i) => {
    const yy = y + 108 + i * 52, got = state.earned.has(a.id);
    ctx.fillStyle = got ? 'rgba(255,209,102,.16)' : 'rgba(255,255,255,.04)';
    roundRect(ctx, x + 22, yy - 26, w - 44, 44, 10); ctx.fill();
    ctx.font = '800 21px Georgia'; ctx.fillStyle = got ? '#ffd166' : '#5d748c'; ctx.fillText(a.icon, x + 40, yy + 4);
    ctx.font = '800 16.5px Georgia'; ctx.fillStyle = got ? '#eef6ff' : '#7d94ad'; ctx.fillText(a.name, x + 78, yy - 2);
    ctx.font = '600 13.5px Georgia'; ctx.fillStyle = got ? '#b9d2ea' : '#637b94'; ctx.fillText(a.text, x + 78, yy + 17);
    if (got) { ctx.font = '800 16px Georgia'; ctx.fillStyle = '#57e6c9'; ctx.textAlign = 'right'; ctx.fillText('✓', x + w - 38, yy + 4); ctx.textAlign = 'left'; }
  });
  ctx.font = '800 17px Georgia'; ctx.fillStyle = '#ffd166'; ctx.fillText('Recent entries', x + 26, y + h - 128);
  ctx.font = '600 14.5px Georgia'; ctx.fillStyle = '#c4d9ee';
  (state.log.slice(-4).reverse()).forEach((entry, i) => ctx.fillText(entry, x + 26, y + h - 100 + i * 24));
  if (!state.log.length) ctx.fillText('No flights yet — the villages are waiting.', x + 26, y + h - 100);
}
export function drawLogScreen(ctx, state) {
  buttons.length = 0;
  titleBlock(ctx, 'Every delivery remembered: honours earned and the last entries in the post book');
  drawLogPanel(ctx, state, W / 2 - 320, 176, 640, 500);
  button(ctx, 'back', W / 2 - 160, 700, 320, 56, '← ROUTE BOARD', { hot: true });
}

// Upgrade shop strip in the hangar: four benches, kroner from delivered mail.
function drawUpgradeShop(ctx, state) {
  panel(ctx, 44, 586, 1192, 30, 0.55);
  ctx.textAlign = 'left'; ctx.font = '800 14px Georgia'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`UPGRADE BENCH - wallet ${state.wallet.toLocaleString()} kr`, 58, 606);
  UPGRADES.forEach((up, i) => {
    const lvl = state.upgrades[up.id] || 0;
    const cost = upgradeCost(up.id, state.upgrades);
    const x = 372 + i * 216;
    const afford = cost !== null && state.wallet >= cost;
    buttons.push({ id: `buy:${up.id}`, x, y: 589, w: 204, h: 24 });
    ctx.fillStyle = afford ? 'rgba(255,209,102,.92)' : 'rgba(20,44,74,.9)';
    roundRect(ctx, x, 589, 204, 24, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(140,190,235,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.font = '800 12.5px Georgia'; ctx.textAlign = 'center';
    ctx.fillStyle = afford ? '#2a1d05' : '#9db8d2';
    const pips = '●'.repeat(lvl) + '○'.repeat(3 - lvl);
    ctx.fillText(cost === null ? `${up.name} ${pips} MAX` : `${up.name} ${pips} - ${cost} kr`, x + 102, 605);
  });
  ctx.textAlign = 'left';
}
