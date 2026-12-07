// Ship motion: thrust, drift, braking, boost, gravity slingshots, hazards.
export function createShipState() {
  return {
    x: 150, y: 90, vx: 26, vy: -8, angle: -0.35,
    fuel: 100, fuelMax: 100, hull: 100, science: 12, scrap: 6,
    thrusting: false, boosting: false, braking: false, speed: 0,
    engine: 1, scanner: 1, shield: 0,
  };
}
export function applyThrustAndDrift(state, input, dt) {
  const ship = state.ship;
  let ax = 0, ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  const len = Math.hypot(ax, ay);
  ship.boosting = Boolean(input.boost && len > 0 && ship.fuel > 0);
  ship.thrusting = Boolean(len > 0 && ship.fuel > 0 && state.mode === 'playing');
  if (ship.thrusting) {
    const power = (ship.boosting ? 330 : 185) * (1 + (ship.engine - 1) * 0.22);
    ship.vx += (ax / len) * power * dt;
    ship.vy += (ay / len) * power * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - dt * (ship.boosting ? 3.4 : 1.15));
    state.audio?.thrust(ship.boosting);
  }
  ship.braking = Boolean(input.brake && state.mode === 'playing');
  if (ship.braking) {
    const damp = Math.pow(0.12, dt);
    ship.vx *= damp; ship.vy *= damp;
    ship.fuel = Math.max(0, ship.fuel - dt * 0.35);
  }
  applyGravitySlingshots(state, dt);
  // Gentle drag keeps drift readable without killing inertia.
  const drag = Math.pow(0.86, dt);
  ship.vx *= drag; ship.vy *= drag;
  const maxSpeed = ship.boosting ? 430 : 320;
  ship.speed = Math.hypot(ship.vx, ship.vy);
  if (ship.speed > maxSpeed) {
    ship.vx *= maxSpeed / ship.speed; ship.vy *= maxSpeed / ship.speed;
    ship.speed = maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const distHome = Math.hypot(ship.x, ship.y);
  if (distHome > 4600) {
    ship.x *= 4600 / distHome; ship.y *= 4600 / distHome;
    ship.vx *= 0.4; ship.vy *= 0.4;
  }
  if (ship.speed > 24 && !ship.thrusting) ship.angle = Math.atan2(ship.vy, ship.vx);
  applyHazardExposure(state, dt);
}
export function applyGravitySlingshots(state, dt) {
  const ship = state.ship;
  for (const site of state.sites) {
    if (site.radius < 58) continue;
    const dx = site.x - ship.x, dy = site.y - ship.y;
    const d2 = dx * dx + dy * dy;
    const reach = site.radius * 5.2;
    if (d2 > reach * reach || d2 < 1) continue;
    const d = Math.sqrt(d2);
    const pull = Math.min(150, (site.radius * 900) / Math.max(d2, 900));
    ship.vx += (dx / d) * pull * dt;
    ship.vy += (dy / d) * pull * dt;
    if (d < reach * 0.62 && state.time - (state.lastSlingshotNote || -9) > 9) {
      state.lastSlingshotNote = state.time;
      state.pendingLog?.push(['GRAVITY SLINGSHOT — free speed, no fuel burned.', '#7fe7ff']);
    }
  }
}
export function applyHazardExposure(state, dt) {
  const ship = state.ship;
  let danger = 0;
  for (const site of state.sites) {
    if (!site.hazardRadius) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (d < site.hazardRadius) danger = Math.max(danger, 1 - d / site.hazardRadius);
  }
  state.hazardLevel = danger;
  if (danger > 0.05 && state.mode === 'playing') {
    const bite = danger * dt * (7 - ship.shield * 1.6);
    ship.hull = Math.max(0, ship.hull - Math.max(0.4, bite));
    if (state.time - (state.lastAlarm || -9) > 4) {
      state.lastAlarm = state.time;
      state.pendingLog?.push(['RADIATION SHEAR — hull taking damage. Break away!', '#ff7b72']);
      state.audio?.alarm();
    }
  }
}
export function distanceToSite(ship, site) {
  return Math.hypot(site.x - ship.x, site.y - ship.y);
}
