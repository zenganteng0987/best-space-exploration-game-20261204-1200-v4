// Space rendering: nebula, parallax stars, planets, hazards, route lines.
import { SITE_KINDS, seededRandom } from './world-gen.js';

export function worldToScreen(state, x, y) {
  return { x: x - state.camera.x, y: y - state.camera.y };
}
export function drawSpaceBackdrop(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#071a33'); g.addColorStop(0.55, '#04101f'); g.addColorStop(1, '#020610');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  drawNebulaClouds(ctx, state);
  drawParallaxStarfield(ctx, state, 0.18, 150, 1.1, 0.55);
  drawParallaxStarfield(ctx, state, 0.42, 110, 1.8, 0.85);
  drawZoneRings(ctx, state);
}
function drawNebulaClouds(ctx, state) {
  const clouds = [
    [300, -200, 560, 'rgba(46,168,255,0.16)'], [1500, 500, 700, 'rgba(123,47,247,0.13)'],
    [-900, 700, 640, 'rgba(53,208,127,0.10)'], [2400, -1400, 820, 'rgba(255,110,140,0.10)'],
    [-2200, -1600, 760, 'rgba(46,168,255,0.11)'],
  ];
  for (const [x, y, r, color] of clouds) {
    const p = worldToScreen(state, x - state.camera.x * 0.12, y - state.camera.y * 0.12);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  }
}
function drawParallaxStarfield(ctx, state, factor, count, size, alpha) {
  const rand = seededRandom(factor < 0.3 ? 777 : 31337);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const bx = rand() * 1600 - 160, by = rand() * 1000 - 140;
    const tw = 0.65 + 0.35 * Math.sin(state.time * (1 + rand() * 2) + i);
    let x = (bx - state.camera.x * factor) % 1600; if (x < -160) x += 1600;
    let y = (by - state.camera.y * factor) % 1000; if (y < -140) y += 1000;
    ctx.globalAlpha = alpha * tw;
    ctx.fillStyle = i % 9 === 0 ? '#ffe3b3' : i % 5 === 0 ? '#a8f0ff' : '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, size * (0.6 + rand() * 0.8), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawZoneRings(ctx, state) {
  const home = worldToScreen(state, 0, 0);
  for (const [r, color, label] of [
    [1250, 'rgba(127,231,255,0.20)', 'MID REACH'],
    [2450, 'rgba(255,209,102,0.20)', 'OUTER DARK'],
  ]) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash([14, 18]);
    ctx.beginPath(); ctx.arc(home.x, home.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color.replace('0.20', '0.85');
    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.fillText(label, home.x + r * 0.72, home.y - r * 0.72);
    ctx.restore();
  }
}
export function drawRouteLine(ctx, state) {
  const target = state.target;
  if (!target) return;
  const ship = worldToScreen(state, state.ship.x, state.ship.y);
  const dest = worldToScreen(state, target.x, target.y);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]); ctx.lineDashOffset = -state.time * 40;
  ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(dest.x, dest.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  const pulse = target.radius + 16 + Math.sin(state.time * 4) * 5;
  ctx.beginPath(); ctx.arc(dest.x, dest.y, pulse, 0, Math.PI * 2); ctx.stroke();
  for (const a of [0.7, 2.27, 3.84, 5.41]) {
    ctx.beginPath();
    ctx.moveTo(dest.x + Math.cos(a) * (pulse + 4), dest.y + Math.sin(a) * (pulse + 4));
    ctx.lineTo(dest.x + Math.cos(a) * (pulse + 18), dest.y + Math.sin(a) * (pulse + 18));
    ctx.stroke();
  }
  ctx.restore();
}
export function drawWaypointMarker(ctx, state) {
  if (!state.waypoint) return;
  const p = worldToScreen(state, state.waypoint.x, state.waypoint.y);
  ctx.save(); ctx.strokeStyle = '#7fe7ff'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x - 14, p.y); ctx.lineTo(p.x + 14, p.y);
  ctx.moveTo(p.x, p.y - 14); ctx.lineTo(p.x, p.y + 14);
  ctx.stroke();
  ctx.font = '700 13px "Segoe UI", sans-serif'; ctx.fillStyle = '#a8f0ff';
  ctx.fillText('WAYPOINT', p.x + 18, p.y - 10);
  ctx.restore();
}
export function drawAllSites(ctx, state) {
  for (const site of state.sites) {
    const p = worldToScreen(state, site.x, site.y);
    if (p.x < -260 || p.x > 1540 || p.y < -260 || p.y > 980) continue;
    if (!site.revealed) { drawUnrevealedBlip(ctx, state, site, p); continue; }
    if (site.hazardRadius) drawHazardField(ctx, state, site, p);
    drawPlanetWithTerminator(ctx, state, site, p);
    drawSiteLabel(ctx, state, site, p);
  }
}
function drawUnrevealedBlip(ctx, state, site, p) {
  ctx.save();
  ctx.globalAlpha = 0.55 + 0.3 * Math.sin(state.time * 3 + site.id);
  ctx.fillStyle = '#7fe7ff';
  ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(127,231,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.font = '700 12px "Segoe UI", sans-serif'; ctx.fillStyle = '#a8f0ff';
  ctx.fillText('? SIGNAL', p.x + 18, p.y + 4);
  ctx.restore();
}
function drawHazardField(ctx, state, site, p) {
  const g = ctx.createRadialGradient(p.x, p.y, site.radius, p.x, p.y, site.hazardRadius);
  g.addColorStop(0, 'rgba(255,78,205,0.20)'); g.addColorStop(1, 'rgba(255,78,205,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(p.x, p.y, site.hazardRadius, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.strokeStyle = 'rgba(255,78,205,0.45)'; ctx.setLineDash([8, 12]);
  ctx.beginPath(); ctx.arc(p.x, p.y, site.hazardRadius, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
export function drawPlanetWithTerminator(ctx, state, site, p) {
  const kind = SITE_KINDS[site.kind];
  const r = site.radius;
  ctx.save();
  const glow = ctx.createRadialGradient(p.x, p.y, r * 0.6, p.x, p.y, r * 1.9);
  glow.addColorStop(0, kind.glow + '55'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.9, 0, Math.PI * 2); ctx.fill();
  if (site.kind === 'home' || site.kind === 'derelict') drawStationStructure(ctx, state, site, p);
  else if (site.kind === 'comet') drawCometBody(ctx, state, site, p);
  else if (site.kind === 'anomaly') drawAnomalyCore(ctx, state, site, p);
  else {
    if (site.ring) drawPlanetRing(ctx, site, p, false);
    const body = ctx.createRadialGradient(p.x - r * 0.45, p.y - r * 0.45, r * 0.15, p.x, p.y, r * 1.25);
    body.addColorStop(0, '#ffffff'); body.addColorStop(0.28, kind.color);
    body.addColorStop(0.78, shadeColor(kind.color, -70)); body.addColorStop(1, '#050b18');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    drawSurfaceDetail(ctx, state, site, p);
    // Terminator shadow for a readable day/night edge.
    const term = ctx.createLinearGradient(p.x - r, p.y, p.x + r, p.y);
    term.addColorStop(0.45, 'rgba(0,0,0,0)'); term.addColorStop(1, 'rgba(0,0,10,0.62)');
    ctx.fillStyle = term;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = kind.glow; ctx.globalAlpha = 0.75; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 1.5, Math.PI * 0.55, Math.PI * 1.45); ctx.stroke();
    ctx.globalAlpha = 1;
    if (site.ring) drawPlanetRing(ctx, site, p, true);
    drawMoons(ctx, state, site, p);
  }
  ctx.restore();
}
function drawSurfaceDetail(ctx, state, site, p) {
  const rand = seededRandom(site.seed);
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, site.radius - 1, 0, Math.PI * 2); ctx.clip();
  if (site.kind === 'gas' || site.kind === 'storm') {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.20)' : 'rgba(90,50,20,0.20)';
      const yy = p.y - site.radius + (i + 0.5) * (site.radius * 2 / 6);
      ctx.beginPath(); ctx.ellipse(p.x, yy, site.radius, site.radius * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (site.kind === 'crystal') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 9; i++) {
      const x = p.x + (rand() - 0.5) * site.radius * 1.5;
      const y = p.y + (rand() - 0.5) * site.radius * 1.5;
      const h = 14 + rand() * 26;
      ctx.beginPath(); ctx.moveTo(x - 7, y + 8); ctx.lineTo(x, y - h); ctx.lineTo(x + 7, y + 8); ctx.closePath(); ctx.fill();
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const x = p.x + (rand() - 0.5) * site.radius * 1.7;
      const y = p.y + (rand() - 0.5) * site.radius * 1.7;
      const rr = 5 + rand() * site.radius * 0.34;
      ctx.fillStyle = site.kind === 'lava' ? 'rgba(255,210,80,0.75)'
        : site.kind === 'ocean' || site.kind === 'jungle' ? 'rgba(30,220,150,0.45)'
        : 'rgba(255,255,255,0.28)';
      ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.55, rand() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
function drawPlanetRing(ctx, site, p, front) {
  ctx.save();
  ctx.translate(p.x, p.y); ctx.rotate(-0.32); ctx.scale(1, 0.34);
  ctx.strokeStyle = 'rgba(255,227,179,0.85)'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius * 1.55, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(168,240,255,0.5)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius * 1.82, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
function drawMoons(ctx, state, site, p) {
  for (let i = 0; i < site.moons; i++) {
    const a = state.time * (0.12 + i * 0.05) + site.id + i * 2.2;
    const d = site.radius * (1.9 + i * 0.55);
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.72;
    ctx.fillStyle = '#d9e8f5';
    ctx.beginPath(); ctx.arc(x, y, 7 - i, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,20,0.45)';
    ctx.beginPath(); ctx.arc(x + 3, y, 6 - i, 0, Math.PI * 2); ctx.fill();
  }
}
function drawStationStructure(ctx, state, site, p) {
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(state.time * 0.15 + site.id) * 0.08);
  const broken = site.kind === 'derelict';
  ctx.strokeStyle = broken ? '#8fa5ba' : '#ffd166'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 34, broken ? 0.4 : 0, broken ? 4.6 : Math.PI * 2); ctx.stroke();
  ctx.fillStyle = broken ? '#5d7186' : '#2a4a63';
  ctx.fillRect(-10, -42, 20, 84);
  ctx.fillStyle = '#7fe7ff';
  ctx.fillRect(-46, -8, 34, 16); ctx.fillRect(12, -8, 34, 16);
  ctx.fillStyle = broken ? '#ff7b72' : '#b6ffd9';
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(0, i * 15, 3.2, 0, Math.PI * 2); ctx.fill(); }
  if (!broken) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -50, 5 + Math.sin(state.time * 5) * 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawCometBody(ctx, state, site, p) {
  ctx.save();
  const tail = ctx.createLinearGradient(p.x, p.y, p.x + 190, p.y - 80);
  tail.addColorStop(0, 'rgba(168,240,255,0.75)'); tail.addColorStop(1, 'rgba(168,240,255,0)');
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 16); ctx.lineTo(p.x + 200, p.y - 95); ctx.lineTo(p.x + 215, p.y - 55);
  ctx.lineTo(p.x, p.y + 16); ctx.closePath(); ctx.fill();
  const body = ctx.createRadialGradient(p.x - 8, p.y - 8, 2, p.x, p.y, 30);
  body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#5fb8d8');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawAnomalyCore(ctx, state, site, p) {
  ctx.save(); ctx.translate(p.x, p.y);
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(255,78,205,0.8)' : 'rgba(168,240,255,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 26 + i * 13, state.time * (0.7 + i * 0.22) + i, state.time * (0.7 + i * 0.22) + i + 4.2);
    ctx.stroke();
  }
  ctx.fillStyle = '#020208';
  ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function drawSiteLabel(ctx, state, site, p) {
  const kind = SITE_KINDS[site.kind];
  const y = p.y + site.radius + 24;
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '800 16px "Segoe UI", sans-serif';
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(2,8,20,0.9)';
  ctx.strokeText(site.name.toUpperCase(), p.x, y);
  ctx.fillStyle = site.surveyed ? '#8be9b0' : '#ffffff';
  ctx.fillText(site.name.toUpperCase(), p.x, y);
  ctx.font = '700 12px "Segoe UI", sans-serif';
  const detail = site.kind === 'home' ? 'RETURN HERE TO WIN'
    : site.surveyed ? '✓ SURVEYED'
    : `${kind.label} · +${site.science} SCI${site.fuelYield ? ` · +${site.fuelYield} FUEL` : ''}${site.risk ? ` · RISK ${'▲'.repeat(site.risk)}` : ''}`;
  ctx.strokeText(detail, p.x, y + 17);
  ctx.fillStyle = site.surveyed ? '#8be9b0' : '#ffd166';
  ctx.fillText(detail, p.x, y + 17);
  ctx.restore();
}
export function shadeColor(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount), g = clamp(((n >> 8) & 255) + amount), b = clamp((n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}
export function drawScanPulse(ctx, state) {
  if (!state.scan) return;
  const p = worldToScreen(state, state.scan.x, state.scan.y);
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const r = state.scan.radius - i * 70;
    if (r <= 0) continue;
    ctx.globalAlpha = Math.max(0, 0.85 - i * 0.25) * (1 - state.scan.radius / state.scan.maxRadius * 0.55);
    ctx.strokeStyle = '#7fe7ff'; ctx.lineWidth = i === 0 ? 5 : 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.font = '800 15px "Segoe UI", sans-serif'; ctx.fillStyle = '#a8f0ff';
  ctx.fillText('SCANNING…', p.x + 18, p.y - state.scan.radius * 0.72);
  ctx.restore();
}
export function drawVignette(ctx, state) {
  const g = ctx.createRadialGradient(640, 360, 330, 640, 360, 780);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,8,0.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  if (state.hazardLevel > 0.05) {
    ctx.fillStyle = `rgba(255,40,90,${state.hazardLevel * 0.16})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
}
