// HUD: resources, objective, discovery log, minimap, route estimate, overlays.
import { SITE_KINDS, estimateRouteFuel, zoneAtDistance } from './world-gen.js';
import { distanceToSite } from './ship-physics.js';

export function drawGlassPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,18,36,0.82)';
  ctx.strokeStyle = 'rgba(127,231,255,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,209,102,0.9)';
  ctx.fillRect(x + 12, y, 44, 3);
  ctx.restore();
}
export function drawHudPanels(ctx, state) {
  drawResourcePanel(ctx, state);
  drawObjectiveBanner(ctx, state);
  drawDiscoveryLogPanel(ctx, state);
  drawMinimapPanel(ctx, state);
  drawRouteEstimatePanel(ctx, state);
  drawControlsHint(ctx, state);
  if (state.banner && state.time < state.banner.until) drawDiscoveryBanner(ctx, state);
  if (state.choice) drawChoiceCards(ctx, state);
  if (state.mode === 'paused') drawCenterOverlay(ctx, 'PAUSED', 'P or Esc to resume · H for help · R to restart');
  if (state.helpOpen) drawHelpOverlay(ctx);
  if (state.mode === 'won' || state.mode === 'lost') drawEndScreen(ctx, state);
}
function resourceRow(ctx, x, y, label, value, frac, color) {
  ctx.font = '800 13px "Segoe UI", sans-serif'; ctx.fillStyle = '#9fd8ef';
  ctx.fillText(label, x, y);
  ctx.font = '800 27px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(value, x + 86, y + 3);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y + 9, 218, 8, 4); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y + 9, 218 * Math.max(0, Math.min(1, frac)), 8, 4); ctx.fill();
}
export function drawResourcePanel(ctx, state) {
  const ship = state.ship;
  drawGlassPanel(ctx, 16, 14, 272, 212);
  ctx.save();
  ctx.font = '900 19px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText('★ STARLIGHT PROSPECT', 30, 42);
  resourceRow(ctx, 30, 72, 'FUEL', `${Math.ceil(ship.fuel)}/${ship.fuelMax}`, ship.fuel / ship.fuelMax, ship.fuel < 22 ? '#ff5d5d' : '#ffb347');
  resourceRow(ctx, 30, 112, 'HULL', `${Math.ceil(ship.hull)}%`, ship.hull / 100, ship.hull < 30 ? '#ff5d5d' : '#35d07f');
  ctx.font = '800 13px "Segoe UI", sans-serif'; ctx.fillStyle = '#9fd8ef';
  ctx.fillText('SCIENCE', 30, 152); ctx.fillText('SCRAP', 150, 152);
  ctx.font = '800 30px "Segoe UI", sans-serif'; ctx.fillStyle = '#7fe7ff';
  ctx.fillText(String(ship.science), 30, 186);
  ctx.fillStyle = '#ffd166'; ctx.fillText(String(ship.scrap), 150, 186);
  ctx.font = '800 14px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`SURVEYED ${state.surveyedCount}/8`, 30, 210);
  ctx.fillStyle = state.sol > 9.5 ? '#ff9f9f' : '#9fd8ef';
  ctx.fillText(`SOL ${state.sol.toFixed(1)} / 12`, 150, 210);
  ctx.restore();
}
export function drawObjectiveBanner(ctx, state) {
  drawGlassPanel(ctx, 352, 14, 560, 54);
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '900 20px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffffff';
  const left = Math.max(0, 8 - state.surveyedCount);
  ctx.fillText(left > 0
    ? `SURVEY ${left} MORE SITE${left > 1 ? 'S' : ''} · RETURN HOME BEFORE SOL 12`
    : 'CHARTS COMPLETE — RETURN TO HEARTH STATION!', 632, 40);
  ctx.font = '700 13px "Segoe UI", sans-serif'; ctx.fillStyle = '#9fd8ef';
  ctx.fillText(zoneAtDistance(Math.hypot(state.ship.x, state.ship.y)), 632, 60);
  ctx.restore();
}
export function drawDiscoveryLogPanel(ctx, state) {
  drawGlassPanel(ctx, 946, 14, 318, 254);
  ctx.save();
  ctx.font = '900 16px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText('✦ DISCOVERY LOG', 964, 40);
  ctx.font = '600 13.5px "Segoe UI", sans-serif';
  const lines = state.log.slice(-6);
  let logY = 66;
  for (const entry of lines) {
    ctx.fillStyle = entry.color;
    logY += wrapText(ctx, entry.text, 964, logY, 284, 15, 2) * 15 + 7;
  }
  ctx.restore();
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '', drawn = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + drawn * lineHeight);
      drawn++; line = word;
      if (drawn >= maxLines) return drawn;
    } else line = test;
  }
  if (line && drawn < maxLines) { ctx.fillText(line, x, y + drawn * lineHeight); drawn++; }
  return drawn;
}
export function drawMinimapPanel(ctx, state) {
  const x = 1036, y = 478, w = 228, h = 228;
  drawGlassPanel(ctx, x, y, w, h);
  ctx.save();
  ctx.font = '900 14px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText('STAR CHART', x + 14, y + 24);
  const cx = x + w / 2, cy = y + h / 2 + 8, scale = 92 / 4300;
  ctx.strokeStyle = 'rgba(127,231,255,0.35)';
  for (const r of [1250, 2450, 4300]) {
    ctx.beginPath(); ctx.arc(cx, cy, r * scale, 0, Math.PI * 2); ctx.stroke();
  }
  for (const site of state.sites) {
    const px = cx + site.x * scale, py = cy + site.y * scale;
    ctx.fillStyle = site.kind === 'home' ? '#ffd166'
      : site.surveyed ? '#35d07f' : site.revealed ? SITE_KINDS[site.kind].color : 'rgba(127,231,255,0.5)';
    ctx.beginPath(); ctx.arc(px, py, site.kind === 'home' ? 5 : 3.4, 0, Math.PI * 2); ctx.fill();
    if (state.target === site) {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.stroke();
    }
  }
  const sx = cx + state.ship.x * scale, sy = cy + state.ship.y * scale;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(sx + Math.cos(state.ship.angle) * 9, sy + Math.sin(state.ship.angle) * 9);
  ctx.lineTo(sx + Math.cos(state.ship.angle + 2.5) * 7, sy + Math.sin(state.ship.angle + 2.5) * 7);
  ctx.lineTo(sx + Math.cos(state.ship.angle - 2.5) * 7, sy + Math.sin(state.ship.angle - 2.5) * 7);
  ctx.closePath(); ctx.fill();
  ctx.font = '700 11px "Segoe UI", sans-serif'; ctx.fillStyle = '#9fd8ef';
  ctx.fillText('INNER · MID · OUTER DARK', x + 34, y + h - 10);
  ctx.restore();
}
export function drawRouteEstimatePanel(ctx, state) {
  const target = state.target;
  if (!target) return;
  const est = estimateRouteFuel(state.ship.x, state.ship.y, target);
  const enough = state.ship.fuel >= est.fuel;
  drawGlassPanel(ctx, 352, 612, 560, 92);
  ctx.save();
  ctx.font = '900 19px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`➤ ${target.name.toUpperCase()} — ${SITE_KINDS[target.kind].label}`, 372, 642);
  ctx.font = '700 15px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffffff';
  const reward = target.kind === 'home' ? 'deliver charts · win the expedition'
    : target.surveyed ? 'already surveyed'
    : `reward +${target.science} science · +${target.scrap} scrap${target.fuelYield ? ` · +${target.fuelYield} fuel` : ''}`;
  ctx.fillText(`${est.dist} u away · ≈${est.fuel} fuel · risk ${target.risk ? '▲'.repeat(target.risk) : 'none'} · ${reward}`, 372, 668);
  ctx.fillStyle = enough ? '#8be9b0' : '#ff7b72';
  ctx.font = '800 15px "Segoe UI", sans-serif';
  ctx.fillText(enough
    ? `Tanks hold ${Math.ceil(state.ship.fuel)} — route is affordable. Drift to save fuel.`
    : `WARNING: tanks hold ${Math.ceil(state.ship.fuel)} — this route may strand you!`, 372, 692);
  ctx.restore();
}
export function drawControlsHint(ctx, state) {
  drawGlassPanel(ctx, 16, 612, 318, 92);
  ctx.save();
  ctx.font = '800 14px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('WASD thrust · SHIFT boost · X brake', 30, 638);
  ctx.fillText('SPACE scan · E survey faster', 30, 660);
  ctx.font = '700 13px "Segoe UI", sans-serif'; ctx.fillStyle = '#9fd8ef';
  ctx.fillText('Click site = route · click space = waypoint', 30, 682);
  ctx.fillText('P pause · H help · M mute · R restart', 30, 700);
  ctx.restore();
}
export function drawDiscoveryBanner(ctx, state) {
  const remain = state.banner.until - state.time;
  ctx.save();
  ctx.globalAlpha = Math.min(1, remain / 0.6);
  drawGlassPanel(ctx, 330, 84, 620, 86);
  ctx.textAlign = 'center';
  ctx.font = '900 24px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText(state.banner.title, 640, 122);
  ctx.font = '600 15.5px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(state.banner.sub.length > 78 ? state.banner.sub.slice(0, 78) : state.banner.sub, 640, 148);
  ctx.restore();
}
export function choiceCardRects() {
  return [
    { x: 330, y: 470, w: 290, h: 118 },
    { x: 660, y: 470, w: 290, h: 118 },
  ];
}
export function drawChoiceCards(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,8,20,0.45)'; ctx.fillRect(0, 430, 1280, 190);
  ctx.textAlign = 'center';
  ctx.font = '900 20px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText(state.choice.title, 640, 458);
  choiceCardRects().forEach((rect, i) => {
    const opt = state.choice.options[i];
    drawGlassPanel(ctx, rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = '#7fe7ff';
    ctx.font = '900 15px "Segoe UI", sans-serif';
    ctx.fillText(`PRESS ${i + 1} OR CLICK`, rect.x + rect.w / 2, rect.y + 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 23px "Segoe UI", sans-serif';
    ctx.fillText(opt.label, rect.x + rect.w / 2, rect.y + 62);
    ctx.fillStyle = '#cfeeff';
    ctx.font = '600 16px "Segoe UI", sans-serif';
    ctx.fillText(opt.detail, rect.x + rect.w / 2, rect.y + 92);
  });
  ctx.restore();
}
function drawCenterOverlay(ctx, title, sub) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,8,20,0.62)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.font = '900 54px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText(title, 640, 340);
  ctx.font = '600 19px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(sub, 640, 386);
  ctx.restore();
}
export function drawHelpOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,8,20,0.78)'; ctx.fillRect(0, 0, 1280, 720);
  drawGlassPanel(ctx, 300, 110, 680, 500);
  ctx.font = '900 32px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText('HOW TO EXPLORE', 340, 162);
  ctx.font = '600 18px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffffff';
  const lines = [
    'WASD / arrows — thrust. You drift: plan your braking.',
    'SHIFT — boost (fast, thirsty).  X — brake burn.',
    'SPACE — scan pulse: reveals hidden sites nearby.',
    'Fly close to a site to survey it; hold E to survey faster.',
    'Click a planet to plot a route and see its fuel estimate.',
    'Click empty space to drop a waypoint.',
    'Outer Dark sites pay far more — and bite far harder.',
    'Derelicts carry fuel. Gas giants slingshot you for free.',
    'Survey 8 sites, then return to Hearth Station before Sol 12.',
    'Run dry, lose the hull, or miss Sol 12 and the expedition ends.',
    '',
    'P pause · M mute · R restart · H close help',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 340, 206 + i * 32));
  ctx.restore();
}
export function drawEndScreen(ctx, state) {
  const won = state.mode === 'won';
  ctx.save();
  ctx.fillStyle = 'rgba(2,8,20,0.66)'; ctx.fillRect(0, 0, 1280, 720);
  drawGlassPanel(ctx, 340, 170, 600, 380);
  ctx.textAlign = 'center';
  ctx.font = '900 44px "Segoe UI", sans-serif';
  ctx.fillStyle = won ? '#8be9b0' : '#ff7b72';
  ctx.fillText(won ? '★ EXPEDITION COMPLETE' : 'EXPEDITION LOST', 640, 248);
  ctx.font = '600 19px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(state.endReason || '', 640, 292);
  ctx.font = '800 24px "Segoe UI", sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`SCORE ${state.score}`, 640, 348);
  ctx.font = '600 18px "Segoe UI", sans-serif'; ctx.fillStyle = '#cfeeff';
  ctx.fillText(`${state.surveyedCount} sites surveyed · ${state.ship.science} science · ${state.ship.scrap} scrap`, 640, 392);
  ctx.fillText(`Hull ${Math.ceil(state.ship.hull)}% · Fuel ${Math.ceil(state.ship.fuel)} · Sol ${state.sol.toFixed(1)}`, 640, 424);
  ctx.font = '900 20px "Segoe UI", sans-serif'; ctx.fillStyle = '#7fe7ff';
  ctx.fillText('Press R or click to fly again', 640, 486);
  ctx.restore();
}
export function nearestSiteForClick(state, worldX, worldY) {
  let best = null, bestDist = Infinity;
  for (const site of state.sites) {
    if (!site.revealed) continue;
    const d = Math.hypot(site.x - worldX, site.y - worldY);
    if (d < Math.max(site.radius + 34, 74) && d < bestDist) { best = site; bestDist = d; }
  }
  return best;
}
export function targetDistanceLabel(state) {
  return state.target ? Math.round(distanceToSite(state.ship, state.target)) : null;
}
