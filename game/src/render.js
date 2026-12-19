// Chase-view renderer: aurora sky, fjord water, islands, villages, rings, strip and the aeroplane.
import { WORLD, channelCentre } from './world.js';
import { clamp } from './flight.js';

export const W = 1280, H = 800;
export function project(f, x, alt, z) {
  const dz = z - f.z; if (dz < 30) return null;
  const s = 620 / dz;
  return { x: W / 2 + (x - f.x) * s - Math.sin(f.heading) * 240 * Math.min(1, dz / 4000), y: 408 + (f.alt - alt) * s + f.pitch * 190, s, dz };
}
export function drawScene(ctx, f, world, plane, paint, t, quality = 1) {
  drawSky(ctx, f, world, t);
  drawFarPeaks(ctx, f, world);
  drawWater(ctx, f, t);
  drawFerry(ctx, f, t);
  drawIslands(ctx, f, world);
  drawVillages(ctx, f, world, t);
  drawLighthouses(ctx, f, world, t);
  drawObjectives(ctx, f, world, t);
  drawStrip(ctx, f, world, t);
  drawGhostPlane(ctx, f, t);
  drawPlane(ctx, f, plane, paint, t);
  if (f.shake > 0.03) { ctx.fillStyle = `rgba(255,70,50,${f.shake * 0.05})`; ctx.fillRect(0, 0, W, H); }
}
function drawSky(ctx, f, world, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 520);
  g.addColorStop(0, '#060d24'); g.addColorStop(0.42, '#12315c'); g.addColorStop(0.72, '#3d5a7d'); g.addColorStop(1, '#c97e4e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const s of world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + s.tw));
    ctx.fillStyle = `rgba(230,242,255,${a * (1 - s.y)})`;
    ctx.fillRect(s.x * W, s.y * 620, s.s, s.s);
  }
  // Moon with a soft halo, upper right.
  const mx = 1052, my = 104;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 120);
  halo.addColorStop(0, 'rgba(240,246,255,.55)'); halo.addColorStop(1, 'rgba(240,246,255,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 120, 0, 7); ctx.fill();
  ctx.fillStyle = '#eef3f8'; ctx.beginPath(); ctx.arc(mx, my, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#d7e0ea'; ctx.beginPath(); ctx.arc(mx - 10, my + 6, 6, 0, 7); ctx.arc(mx + 12, my - 9, 4, 0, 7); ctx.fill();
  // Aurora curtains: layered sine ribbons with vertical falloff strokes.
  const surge = f.weatherActive === 'aurora' ? 1.9 : 1;
  const bands = [ ['rgba(72,255,178,', 118, 46, 0.5 * surge], ['rgba(64,200,255,', 168, 62, 0.34 * surge], ['rgba(190,120,255,', 84, 34, 0.22 * surge] ];
  for (const [col, base, amp, alpha] of bands) {
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 16) {
      const y = base + Math.sin(x / 240 + t * 0.24) * amp + Math.sin(x / 83 - t * 0.11) * 14;
      x === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let x = W + 40; x >= -40; x -= 16) {
      const y = base + 130 + Math.sin(x / 240 + t * 0.24) * amp + Math.sin(x / 61 + t * 0.17) * 22;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const ag = ctx.createLinearGradient(0, base - 60, 0, base + 210);
    ag.addColorStop(0, col + '0)'); ag.addColorStop(0.35, col + alpha + ')'); ag.addColorStop(1, col + '0)');
    ctx.fillStyle = ag; ctx.fill();
  }
  // Dusk glow on the horizon where the sun went down behind the passes.
  const dg = ctx.createRadialGradient(430, 468, 20, 430, 468, 560);
  dg.addColorStop(0, 'rgba(255,166,88,.34)'); dg.addColorStop(1, 'rgba(255,166,88,0)');
  ctx.fillStyle = dg; ctx.fillRect(0, 180, W, 420);
}
function drawFarPeaks(ctx, f, world) {
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side < 0 ? -60 : W + 60, 520);
    for (let i = 0; i <= 10; i++) {
      const z = f.z + 2500 + i * 2600, p = project(f, channelCentre(z) + side * (3400 + (i % 3) * 500), 620 + ((i * 137) % 520), z);
      if (p) ctx.lineTo(p.x, Math.min(520, p.y));
    }
    ctx.lineTo(side < 0 ? -60 : W + 60, 520); ctx.closePath();
    ctx.fillStyle = side < 0 ? '#1c3350' : '#223c5c'; ctx.fill();
  }
  for (const pk of world.peaks) {
    const p = project(f, channelCentre(pk.z) + pk.side * 2900, pk.h, pk.z);
    if (!p || p.dz > 15000) continue;
    const w = pk.w * p.s, base = project(f, channelCentre(pk.z) + pk.side * 2900, 0, pk.z);
    if (!base) continue;
    ctx.beginPath(); ctx.moveTo(p.x - w / 2, base.y); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + w / 2, base.y); ctx.closePath();
    ctx.fillStyle = '#27466b'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.16, p.y + (base.y - p.y) * 0.3); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + w * 0.16, p.y + (base.y - p.y) * 0.3);
    ctx.lineTo(p.x + w * 0.05, p.y + (base.y - p.y) * 0.22); ctx.lineTo(p.x - w * 0.04, p.y + (base.y - p.y) * 0.36); ctx.closePath();
    ctx.fillStyle = 'rgba(238,246,255,.92)'; ctx.fill();
  }
}
function drawWater(ctx, f, t) {
  const g = ctx.createLinearGradient(0, 430, 0, H);
  g.addColorStop(0, '#2c5878'); g.addColorStop(0.35, '#173d5e'); g.addColorStop(1, '#0a243e');
  ctx.fillStyle = g; ctx.fillRect(0, 452, W, H - 452);
  // Aurora and village-light reflections shimmering down the channel.
  for (let i = 0; i < 90; i++) {
    const z = f.z + 500 + i * 150, c = channelCentre(z), p = project(f, c + Math.sin(i * 7.3) * 700, 0, z);
    if (!p) continue;
    const len = clamp(90 * p.s, 4, 130), hue = i % 5 === 0 ? '255,190,110' : i % 3 === 0 ? '90,255,190' : '140,200,255';
    ctx.fillStyle = `rgba(${hue},${0.1 + 0.16 * Math.abs(Math.sin(t * 1.6 + i))})`;
    ctx.fillRect(p.x - len / 2, p.y, len, Math.max(1, 3 * p.s));
  }
  // Channel edge foam lines converging to the vanishing point.
  ctx.strokeStyle = 'rgba(210,235,255,.28)'; ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) { const z = f.z + 350 + i * 900, p = project(f, channelCentre(z) + side * 1500, 0, z); if (p) i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); }
    ctx.stroke();
  }
}
function drawFerry(ctx, f, t) {
  // The coastal ferry working the channel below, wake spreading behind it.
  const z = f.z + 5200 + Math.sin(t * 0.03) * 900;
  const p = project(f, channelCentre(z) + 420, 0, z); if (!p) return;
  const w = clamp(340 * p.s, 18, 190), h = w * 0.16;
  ctx.strokeStyle = 'rgba(220,240,255,.4)'; ctx.lineWidth = Math.max(1, 4 * p.s);
  ctx.beginPath(); ctx.moveTo(p.x - w * 0.5, p.y); ctx.lineTo(p.x - w * 1.7, p.y + h * 1.5);
  ctx.moveTo(p.x + w * 0.5, p.y); ctx.lineTo(p.x + w * 1.7, p.y + h * 1.5); ctx.stroke();
  ctx.fillStyle = '#16283e'; ctx.beginPath();
  ctx.moveTo(p.x - w / 2, p.y); ctx.lineTo(p.x + w / 2, p.y); ctx.lineTo(p.x + w * 0.38, p.y - h); ctx.lineTo(p.x - w * 0.38, p.y - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8eef2'; ctx.fillRect(p.x - w * 0.34, p.y - h * 1.9, w * 0.68, h * 0.95);
  ctx.fillStyle = '#ffd98a';
  for (let i = 0; i < 9; i++) ctx.fillRect(p.x - w * 0.3 + i * w * 0.07, p.y - h * 1.62, Math.max(2, w * 0.035), Math.max(2, h * 0.34));
  ctx.fillStyle = '#c94f42'; ctx.fillRect(p.x + w * 0.18, p.y - h * 2.7, w * 0.09, h * 0.85);
}
function drawIslands(ctx, f, world) {
  const sorted = world.islands.filter(i => i.z > f.z - 400 && i.z < f.z + 15000).sort((a, b) => b.z - a.z);
  for (const isl of sorted) {
    const top = project(f, isl.x, isl.h, isl.z), base = project(f, isl.x, 0, isl.z);
    if (!top || !base) continue;
    const w = isl.r * 2 * top.s;
    ctx.beginPath();
    ctx.moveTo(base.x - w / 2, base.y);
    ctx.quadraticCurveTo(base.x - w * 0.3, top.y + (base.y - top.y) * 0.25, top.x, top.y);
    ctx.quadraticCurveTo(base.x + w * 0.32, top.y + (base.y - top.y) * 0.3, base.x + w / 2, base.y);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, top.y, 0, base.y);
    g.addColorStop(0, isl.snow > 0.55 ? '#cfe0ee' : '#33513f'); g.addColorStop(0.45, '#24402f'); g.addColorStop(1, '#12261f');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(220,240,255,.35)'; ctx.lineWidth = Math.max(1, 3 * top.s); ctx.stroke();
  }
  for (const tr of world.trees) {
    if (tr.z < f.z + 200 || tr.z > f.z + 7000) continue;
    const p = project(f, tr.x, 60, tr.z); if (!p) continue;
    const h = clamp(46 * p.s * tr.s, 2, 42);
    ctx.fillStyle = '#0e2a1c';
    ctx.beginPath(); ctx.moveTo(p.x - h * 0.32, p.y); ctx.lineTo(p.x, p.y - h); ctx.lineTo(p.x + h * 0.32, p.y); ctx.closePath(); ctx.fill();
  }
}
function drawVillages(ctx, f, world, t) {
  for (const l of world.lights) {
    if (l.z < f.z + 150 || l.z > f.z + 11000) continue;
    const p = project(f, l.x, 26, l.z); if (!p) continue;
    const r = clamp(7 * p.s, 1, 5);
    ctx.fillStyle = `rgba(255,${185 + Math.floor(l.warm * 50)},105,${0.75 + 0.25 * Math.sin(t * 3 + l.x)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    if (p.dz < 4200) { ctx.fillStyle = 'rgba(255,190,110,.16)'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.2, 0, 7); ctx.fill(); }
  }
  for (const v of world.villages) {
    if (v.z < f.z + 300 || v.z > f.z + 8000) continue;
    const p = project(f, v.x, 90, v.z); if (!p) continue;
    if (p.dz < 5200) {
      ctx.font = `600 ${clamp(30 * p.s, 9, 17)}px Georgia`; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(235,244,255,.82)'; ctx.fillText(v.name, p.x, p.y - 16 * p.s);
    }
  }
}
function drawLighthouses(ctx, f, world, t) {
  for (const lh of world.lighthouses) {
    if (lh.z < f.z + 200 || lh.z > f.z + 13000) continue;
    const base = project(f, lh.x, 0, lh.z), top = project(f, lh.x, 150, lh.z);
    if (!base || !top) continue;
    const w = clamp(34 * base.s, 3, 30);
    ctx.fillStyle = '#e9eef2'; ctx.fillRect(top.x - w / 2, top.y, w, base.y - top.y);
    ctx.fillStyle = '#c94f42';
    ctx.fillRect(top.x - w / 2, top.y + (base.y - top.y) * 0.32, w, (base.y - top.y) * 0.2);
    ctx.fillRect(top.x - w / 2, top.y + (base.y - top.y) * 0.68, w, (base.y - top.y) * 0.18);
    const ang = Math.sin(t * 0.55 + lh.phase) * 0.9;
    const beam = ctx.createLinearGradient(top.x, top.y, top.x + Math.sin(ang) * 420, top.y + 60);
    beam.addColorStop(0, 'rgba(255,240,190,.5)'); beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam; ctx.beginPath();
    ctx.moveTo(top.x, top.y); ctx.lineTo(top.x + Math.sin(ang) * 460 - 40, top.y + 120); ctx.lineTo(top.x + Math.sin(ang) * 460 + 60, top.y + 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(top.x, top.y, clamp(10 * base.s, 2, 8), 0, 7); ctx.fill();
  }
}
function drawObjectives(ctx, f, world, t) {
  const next = world.objectives.find(o => !o.done && !o.missed);
  const upcoming = world.objectives.filter(o => !o.done && !o.missed).slice(0, 3);
  for (const o of upcoming) {
    if (o.done || o.z < f.z + 120 || o.z > f.z + 14000) continue;
    const isNext = o === next, pulse = 1 + Math.sin(t * 3.4) * 0.05;
    if (o.kind === 'ring') {
      const p = project(f, o.x, o.alt, o.z); if (!p) continue;
      const r = clamp(o.radius * p.s * pulse, 4, 330);
      ctx.strokeStyle = o.missed ? 'rgba(160,170,180,.35)' : isNext ? '#ffd166' : 'rgba(255,209,102,.55)';
      ctx.lineWidth = clamp(13 * p.s, 2, 15);
      ctx.shadowColor = '#ffb703'; ctx.shadowBlur = isNext ? 26 : 8;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1, ctx.lineWidth * 0.3);
      ctx.beginPath(); ctx.arc(p.x, p.y, r, -0.6, 0.7); ctx.stroke();
      if (isNext && p.dz < 9000) label(ctx, p.x, p.y - r - 14, `◎ ${Math.max(0, Math.round((o.z - f.z) / 10))} m`);
    } else {
      const p = project(f, o.x, o.kind === 'photo' ? o.alt : 0, o.z); if (!p) continue;
      const r = clamp(o.radius * p.s * pulse, 5, 300);
      const col = o.kind === 'drop' ? '#57e6c9' : '#c9a7ff';
      ctx.strokeStyle = isNext ? col : col + '88'; ctx.lineWidth = clamp(9 * p.s, 2, 11);
      ctx.shadowColor = col; ctx.shadowBlur = isNext ? 22 : 6;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * (o.kind === 'drop' ? 0.34 : 0.8), 0, 0, 7); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.font = `${clamp(44 * p.s, 12, 40)}px Georgia`; ctx.textAlign = 'center'; ctx.fillStyle = col;
      ctx.fillText(o.kind === 'drop' ? '▣' : '◉', p.x, p.y + 8);
      if (isNext) label(ctx, p.x, p.y - r * 0.5 - 16, `${o.kind === 'drop' ? 'DROP — SPACE' : 'PHOTO — SPACE'} · ${Math.max(0, Math.round((o.z - f.z) / 10))} m`);
      // Light pillar so the target reads from far off.
      const top = project(f, o.x, 900, o.z);
      if (top && isNext) { ctx.strokeStyle = col + '55'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(top.x, top.y); ctx.stroke(); }
    }
  }
}
function label(ctx, x, y, text) {
  ctx.font = '700 15px Georgia'; const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = 'rgba(5,14,28,.78)'; roundRect(ctx, x - w / 2, y - 15, w, 26, 13); ctx.fill();
  ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 3);
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawStrip(ctx, f, world, t) {
  const cz = channelCentre(WORLD.stripZ), near = WORLD.stripZ - world.route.strip, far = WORLD.stripZ + world.route.strip;
  if (far < f.z) return;
  const corners = [[cz - 175, near], [cz + 175, near], [cz + 175, far], [cz - 175, far]].map(([x, z]) => project(f, x, 6, z));
  if (corners.some(c => !c)) return;
  ctx.beginPath(); corners.forEach((c, i) => i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)); ctx.closePath();
  ctx.fillStyle = '#2b3440'; ctx.fill(); ctx.strokeStyle = 'rgba(240,248,255,.8)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const z = near + (far - near) * i / 10, a = project(f, cz - 175, 6, z), b = project(f, cz + 175, 6, z), c = project(f, cz, 6, z);
    if (!a || !b || !c) continue;
    ctx.fillStyle = i % 2 ? '#ffd166' : '#57e6c9';
    ctx.beginPath(); ctx.arc(a.x, a.y, clamp(9 * a.s, 1.5, 7), 0, 7); ctx.arc(b.x, b.y, clamp(9 * b.s, 1.5, 7), 0, 7); ctx.fill();
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(c.x - clamp(16 * c.s, 1, 12), c.y - 1, clamp(32 * c.s, 2, 24), Math.max(1, 5 * c.s)); }
  }
  const p = project(f, cz, 130, WORLD.stripZ);
  if (p && p.dz < 12000) label(ctx, p.x, p.y - 26, `✈ ${world.route.to} strip · ${Math.max(0, Math.round((WORLD.stripZ - f.z) / 10))} m`);
}
export function drawPlane(ctx, f, plane, paint, t) {
  const cx = f.local ? 0 : W / 2 + Math.sin(f.bank) * 26, cy = f.local ? 0 : 586 - f.pitch * 110 + Math.sin(t * 7) * f.shake * 5;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(f.bank * 0.72); ctx.scale(0.74, 0.74);
  const body = paint ? paint.body : plane.color, trim = paint ? paint.trim : plane.accent;
  // Tailplane and fin.
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.moveTo(-118, 34); ctx.lineTo(-168, 58); ctx.lineTo(-150, 76); ctx.lineTo(-92, 52); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(118, 34); ctx.lineTo(168, 58); ctx.lineTo(150, 76); ctx.lineTo(92, 52); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(0, -66); ctx.lineTo(20, -60); ctx.lineTo(24, 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(2, -58, 5, 0, 7); ctx.fill();
  // Main wing, slightly swept, with tip lights.
  const wing = ctx.createLinearGradient(-300, 0, 300, 0);
  wing.addColorStop(0, trim); wing.addColorStop(0.5, body); wing.addColorStop(1, trim);
  ctx.fillStyle = wing;
  ctx.beginPath(); ctx.moveTo(-306, 66); ctx.quadraticCurveTo(-160, 18, -52, 30); ctx.lineTo(52, 30);
  ctx.quadraticCurveTo(160, 18, 306, 66); ctx.lineTo(292, 92); ctx.quadraticCurveTo(120, 62, 0, 64);
  ctx.quadraticCurveTo(-120, 62, -292, 92); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(8,18,34,.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ff5a4e'; ctx.beginPath(); ctx.arc(-300, 72, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#51ff9a'; ctx.beginPath(); ctx.arc(300, 72, 6, 0, 7); ctx.fill();
  if (f.flaps > 0) { ctx.fillStyle = 'rgba(10,22,40,.55)'; ctx.fillRect(-230, 78, 150, 12); ctx.fillRect(80, 78, 150, 12); }
  // Fuselage from behind-above: spine, canopy, parcel hatch, registration.
  const fus = ctx.createLinearGradient(-58, 0, 58, 0);
  fus.addColorStop(0, trim); fus.addColorStop(0.42, body); fus.addColorStop(0.58, '#ffffff'); fus.addColorStop(1, trim);
  ctx.fillStyle = fus;
  ctx.beginPath(); ctx.moveTo(0, -118); ctx.quadraticCurveTo(52, -70, 56, 18); ctx.quadraticCurveTo(50, 96, 20, 128);
  ctx.lineTo(-20, 128); ctx.quadraticCurveTo(-50, 96, -56, 18); ctx.quadraticCurveTo(-52, -70, 0, -118); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(8,18,34,.5)'; ctx.stroke();
  const canopy = ctx.createLinearGradient(0, -96, 0, -6);
  canopy.addColorStop(0, '#bfe8ff'); canopy.addColorStop(0.55, '#2c5f86'); canopy.addColorStop(1, '#12314e');
  ctx.fillStyle = canopy;
  ctx.beginPath(); ctx.ellipse(0, -52, 30, 48, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.ellipse(-11, -72, 9, 22, -0.35, 0, 7); ctx.fill();
  ctx.fillStyle = trim; roundRect(ctx, -34, 26, 68, 44, 8); ctx.fill();
  ctx.fillStyle = '#fff7dd'; ctx.font = '700 19px Georgia'; ctx.textAlign = 'center'; ctx.fillText('✉ POST', 0, 55);
  ctx.font = '700 14px Georgia'; ctx.fillStyle = 'rgba(10,24,44,.8)'; ctx.fillText('LN-AUR', 0, 96);
  // Propeller blur arc at the nose.
  ctx.strokeStyle = 'rgba(230,242,255,.4)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(0, -122, 88, 17, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(230,242,255,.16)'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.ellipse(0, -122, 98, 21, 0, Math.PI * (0.15 + (t % 0.4)), Math.PI * (0.85 + (t % 0.4))); ctx.stroke();
  // Gear legs when down.
  if (f.gear) {
    ctx.strokeStyle = '#1b2635'; ctx.lineWidth = 8;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 44, 78); ctx.lineTo(sx * 72, 140); ctx.stroke();
      ctx.fillStyle = '#10161f'; ctx.beginPath(); ctx.ellipse(sx * 74, 148, 15, 20, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#cfd8e2'; ctx.beginPath(); ctx.arc(sx * 74, 148, 6, 0, 7); ctx.fill(); }
  }
  ctx.restore();
  // Exhaust shimmer.
  ctx.fillStyle = 'rgba(255,180,90,.18)';
  ctx.beginPath(); ctx.ellipse(cx, cy + (f.local ? 105 : 142), 34 + f.throttle * 30, 10, 0, 0, 7); ctx.fill();
}

// The ghost courier in the world: a translucent orange mailplane with a
// blinking beacon and a name tag, visible whenever it is up the fjord.
function drawGhostPlane(ctx, f, t) {
  const g = f.ghost;
  if (!g || g.finished) return;
  const p = project(f, g.x, g.alt, g.z);
  if (!p || p.dz > 9000) return;
  const scale = clamp(p.s * 1.5, 0.12, 1.15);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(g.z / 1700 + g.wobble) * 0.3);
  ctx.scale(scale, scale);
  ctx.globalAlpha = 0.82;
  // Wings and tail in ghost orange with a pale outline.
  ctx.fillStyle = 'rgba(255,150,70,.78)';
  ctx.strokeStyle = 'rgba(255,220,190,.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-118, 16); ctx.quadraticCurveTo(-40, -4, 0, 2);
  ctx.quadraticCurveTo(40, -4, 118, 16); ctx.quadraticCurveTo(40, 26, 0, 22);
  ctx.quadraticCurveTo(-40, 26, -118, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-34, 58); ctx.lineTo(0, 44); ctx.lineTo(34, 58); ctx.lineTo(0, 66);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Fuselage teardrop, nose up the fjord.
  const body = ctx.createLinearGradient(0, -62, 0, 66);
  body.addColorStop(0, 'rgba(255,214,170,.95)');
  body.addColorStop(0.55, 'rgba(255,150,70,.85)');
  body.addColorStop(1, 'rgba(190,90,40,.85)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.quadraticCurveTo(24, -30, 20, 18);
  ctx.quadraticCurveTo(16, 54, 0, 66);
  ctx.quadraticCurveTo(-16, 54, -20, 18);
  ctx.quadraticCurveTo(-24, -30, 0, -64);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(30,50,80,.85)';
  ctx.beginPath(); ctx.ellipse(0, -34, 11, 19, 0, 0, 7); ctx.fill();
  ctx.restore();
  // Beacon blink and name tag stay screen-sized so the rival reads at range.
  if (Math.sin(t * 5.2) > 0.25) {
    ctx.fillStyle = '#ffb37a';
    ctx.beginPath(); ctx.arc(p.x, p.y - 58 * scale, 4.5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,179,122,.28)';
    ctx.beginPath(); ctx.arc(p.x, p.y - 58 * scale, 13, 0, 7); ctx.fill();
  }
  const tag = `GHOST ${g.name.split(' ')[0].toUpperCase()} ${Math.max(0, Math.round(p.dz / 10))} m`;
  ctx.font = '800 12px Georgia';
  const tw = ctx.measureText(tag).width + 18;
  ctx.fillStyle = 'rgba(52,26,8,.82)';
  roundRect(ctx, p.x - tw / 2, p.y - 96 * scale - 16, tw, 22, 11); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,122,.8)'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = '#ffd9b8'; ctx.textAlign = 'center';
  ctx.fillText(tag, p.x, p.y - 96 * scale - 1);
}
