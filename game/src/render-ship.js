// Ship silhouette, engine flame, particle trails and survey ring.
import { worldToScreen } from './render-space.js';

export function spawnThrustParticles(state, dt) {
  const ship = state.ship;
  if (!ship.thrusting) return;
  const rate = ship.boosting ? 90 : 55;
  state.particleAcc = (state.particleAcc || 0) + rate * dt;
  while (state.particleAcc >= 1) {
    state.particleAcc -= 1;
    const back = ship.angle + Math.PI + (Math.random() - 0.5) * 0.45;
    const speed = 130 + Math.random() * 130;
    state.particles.push({
      x: ship.x - Math.cos(ship.angle) * 30,
      y: ship.y - Math.sin(ship.angle) * 30,
      vx: Math.cos(back) * speed + ship.vx * 0.35,
      vy: Math.sin(back) * speed + ship.vy * 0.35,
      life: 0.55 + Math.random() * 0.4, maxLife: 0.95,
      size: 3 + Math.random() * 5,
      color: ship.boosting ? '#7fe7ff' : Math.random() < 0.5 ? '#ffb347' : '#ff7b35',
    });
  }
}
export function burstDiscoveryParticles(state, x, y, color = '#ffd166') {
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2, speed = 40 + Math.random() * 230;
    state.particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.8 + Math.random() * 0.8, maxLife: 1.6,
      size: 2.5 + Math.random() * 4.5, color: i % 3 ? color : '#ffffff',
    });
  }
}
export function updateAndDrawParticles(ctx, state, dt) {
  state.particles = state.particles.filter((pt) => (pt.life -= dt) > 0);
  ctx.save();
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.25, dt); pt.vy *= Math.pow(0.25, dt);
    const p = worldToScreen(state, pt.x, pt.y);
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
export function drawProspectorShip(ctx, state) {
  const ship = state.ship;
  const p = worldToScreen(state, ship.x, ship.y);
  ctx.save();
  // Soft engine glow so the ship reads at contact-sheet size.
  const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 74);
  glow.addColorStop(0, 'rgba(127,231,255,0.30)'); glow.addColorStop(1, 'rgba(127,231,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(p.x, p.y, 74, 0, Math.PI * 2); ctx.fill();
  ctx.translate(p.x, p.y); ctx.rotate(ship.angle);
  if (ship.thrusting) drawEngineFlame(ctx, state);
  // Wings
  ctx.fillStyle = '#1d6f8e';
  ctx.beginPath();
  ctx.moveTo(-6, -8); ctx.lineTo(-30, -34); ctx.lineTo(-38, -30); ctx.lineTo(-24, -4); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 8); ctx.lineTo(-30, 34); ctx.lineTo(-38, 30); ctx.lineTo(-24, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-36, -34, 7, 9); ctx.fillRect(-36, 25, 7, 9);
  // Hull
  const hull = ctx.createLinearGradient(-34, 0, 42, 0);
  hull.addColorStop(0, '#8fb8cc'); hull.addColorStop(0.45, '#eef8ff'); hull.addColorStop(1, '#ffb347');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(44, 0); ctx.lineTo(16, -15); ctx.lineTo(-24, -13); ctx.lineTo(-34, -6);
  ctx.lineTo(-34, 6); ctx.lineTo(-24, 13); ctx.lineTo(16, 15); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(4,20,36,0.85)'; ctx.lineWidth = 2.5; ctx.stroke();
  // Canopy + survey dish
  ctx.fillStyle = '#123a5c';
  ctx.beginPath(); ctx.ellipse(16, 0, 14, 8.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a8f0ff';
  ctx.beginPath(); ctx.ellipse(19, -2.5, 8, 4, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-14, 0, 10, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#ff5d5d';
  ctx.beginPath(); ctx.arc(-30, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawShipNameplate(ctx, state, p);
  if (state.survey) drawSurveyProgressRing(ctx, state, p);
}
function drawEngineFlame(ctx, state) {
  const boost = state.ship.boosting;
  const flicker = 0.82 + Math.random() * 0.4;
  const len = (boost ? 78 : 52) * flicker;
  const flame = ctx.createLinearGradient(-32, 0, -32 - len, 0);
  flame.addColorStop(0, '#ffffff');
  flame.addColorStop(0.3, boost ? '#7fe7ff' : '#ffd166');
  flame.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(-32, -9); ctx.lineTo(-32 - len, 0); ctx.lineTo(-32, 9); ctx.closePath(); ctx.fill();
}
function drawShipNameplate(ctx, state, p) {
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(2,8,20,0.9)';
  const label = `▲ YOU · ${Math.round(state.ship.speed)} u/s`;
  ctx.strokeText(label, p.x, p.y - 52);
  ctx.fillStyle = '#a8f0ff'; ctx.fillText(label, p.x, p.y - 52);
  ctx.restore();
}
export function drawSurveyProgressRing(ctx, state, p) {
  const frac = state.survey.progress / state.survey.needed;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(p.x, p.y, 58, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(p.x, p.y, 58, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
  ctx.font = '800 15px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(2,8,20,0.9)';
  const text = `SURVEYING ${Math.round(frac * 100)}%`;
  ctx.strokeText(text, p.x, p.y + 82);
  ctx.fillStyle = '#ffd166'; ctx.fillText(text, p.x, p.y + 82);
  ctx.restore();
}
export function drawDriftVector(ctx, state) {
  const ship = state.ship;
  if (ship.speed < 30) return;
  const p = worldToScreen(state, ship.x, ship.y);
  ctx.save();
  ctx.strokeStyle = 'rgba(168,240,255,0.55)'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 7]);
  ctx.beginPath(); ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + ship.vx * 0.85, p.y + ship.vy * 0.85); ctx.stroke();
  ctx.restore();
}
