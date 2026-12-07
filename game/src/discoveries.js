// Scan, survey, discovery log, events, salvage choices and upgrades.
import { SITE_KINDS } from './world-gen.js';
import { distanceToSite } from './ship-physics.js';
import { burstDiscoveryParticles } from './render-ship.js';

const FINDINGS = {
  ocean: ['Bioluminescent reefs pulse under a glassy sea.', 'Tidal singers answer the hull sonar in harmony.', 'A warm current carries mineral-rich plankton.'],
  ice: ['Blue ice shelves hide a frozen river delta.', 'Methane geysers sketch white plumes over the pole.', 'Ancient bubbles hold air from a younger star.'],
  lava: ['Basalt rivers braid across a glowing caldera.', 'Obsidian spires ring a slow magma lake.', 'Sulfur vents feed heat-loving crystal gardens.'],
  desert: ['Dune seas bury a ring of standing stones.', 'Glass shards glitter where lightning struck sand.', 'A dry seabed maps an ocean lost eons ago.'],
  crystal: ['Singing crystals refract starlight into chords.', 'A geode cavern wider than the ship yawns open.', 'Prisms grow in spirals no wind could shape.'],
  gas: ['Storm bands braid around a calm amber eye.', 'Ring ice rings like a struck bell in the sensors.', 'Floating reefs drift in the upper atmosphere.'],
  derelict: ['A silent hauler still guards its fuel bladders.', 'Crew logs end mid-sentence; the cargo is intact.', 'Salvage drones wake, bow, and offer their stores.'],
  comet: ['The tail is rich in water ice and rare salts.', 'A frozen nucleus hides a pocket of warm brine.', 'Dust grains carry amino traces worth a fortune.'],
  anomaly: ['Time runs slow here; the log writes itself twice.', 'Light bends around a door that is not a door.', 'Echoes of your own scan return before you send it.'],
  jungle: ['Canopy towers breathe mist over emerald rivers.', 'Pollen clouds glow where night blooms open.', 'Root bridges span a canyon of green shadow.'],
  storm: ['Lightning forests crackle across violet cloud decks.', 'A permanent cyclone guards a calm bright core.', 'Static rain charges the hull like a battery.'],
};
export function appendDiscoveryLog(state, text, color = '#dff6ff') {
  state.log.push({ text, color, at: state.time });
  if (state.log.length > 9) state.log.splice(0, state.log.length - 9);
}
export function discoveryTextFor(site) {
  const list = FINDINGS[site.kind] || ['Something new waits in the dark.'];
  return list[site.seed % list.length];
}
export function fireScanPulse(state) {
  if (state.mode !== 'playing' || state.scanCooldown > 0) return false;
  const maxRadius = 780 + state.ship.scanner * 190;
  state.scan = { x: state.ship.x, y: state.ship.y, radius: 30, maxRadius };
  state.scanCooldown = 3.2;
  state.audio?.scanPing();
  let found = 0;
  for (const site of state.sites) {
    if (!site.revealed && distanceToSite(state.ship, site) < maxRadius) {
      site.revealed = true; found++;
    }
  }
  appendDiscoveryLog(state, found
    ? `SCAN ANSWERED — ${found} hidden site${found > 1 ? 's' : ''} revealed.`
    : 'SCAN PULSE — charts updated, no new signals.', '#7fe7ff');
  return true;
}
export function updateScanPulse(state, dt) {
  if (state.scanCooldown > 0) state.scanCooldown -= dt;
  if (!state.scan) return;
  state.scan.radius += dt * 620;
  if (state.scan.radius > state.scan.maxRadius) state.scan = null;
}
export function nearestSurveyableSite(state) {
  let best = null, bestDist = Infinity;
  for (const site of state.sites) {
    if (site.kind === 'home' || site.surveyed || !site.revealed) continue;
    const d = distanceToSite(state.ship, site);
    if (d < bestDist) { bestDist = d; best = site; }
  }
  return { site: best, dist: bestDist };
}
export function updateSurveyProgress(state, dt, input) {
  const { site, dist } = nearestSurveyableSite(state);
  const reach = site ? site.radius + 95 : 0;
  state.nearSite = site && dist < reach + 130 ? site : null;
  if (!site || dist > reach || state.mode !== 'playing') {
    if (state.survey && (!site || state.survey.site !== site)) state.survey = null;
    return;
  }
  if (!state.survey || state.survey.site !== site) {
    state.survey = { site, progress: 0, needed: 2.6 };
    appendDiscoveryLog(state, `IN RANGE — surveying ${site.name}…`, '#ffd166');
  }
  // Holding E speeds the survey; drifting nearby still works, slower.
  state.survey.progress += dt * (input.survey ? 1.7 : 0.85);
  if (state.survey.progress >= state.survey.needed) completeSurvey(state, site);
}
export function completeSurvey(state, site) {
  site.surveyed = true;
  state.survey = null;
  state.surveyedCount++;
  const ship = state.ship;
  ship.science += site.science;
  ship.scrap += site.scrap;
  if (site.fuelYield) ship.fuel = Math.min(ship.fuelMax, ship.fuel + site.fuelYield);
  if (site.risk >= 2) ship.hull = Math.max(1, ship.hull - site.risk * 4);
  const finding = discoveryTextFor(site);
  state.banner = {
    title: `DISCOVERY — ${site.name.toUpperCase()}`,
    sub: `${finding}  +${site.science} SCIENCE · +${site.scrap} SCRAP${site.fuelYield ? ` · +${site.fuelYield} FUEL` : ''}`,
    until: state.time + 3.4,
  };
  appendDiscoveryLog(state, `★ ${site.name}: ${finding}`, '#ffd166');
  appendDiscoveryLog(state, `   +${site.science} science · +${site.scrap} scrap${site.fuelYield ? ` · +${site.fuelYield} fuel` : ''} (${state.surveyedCount}/8 surveyed)`, '#8be9b0');
  burstDiscoveryParticles(state, site.x, site.y, SITE_KINDS[site.kind].glow);
  state.audio?.discoveryChime();
  maybeOfferSalvageChoice(state, site);
  maybeOfferUpgrade(state);
}
function maybeOfferSalvageChoice(state, site) {
  if (state.choice || site.id % 3 !== 1) return;
  state.choice = {
    kind: 'salvage',
    title: `SALVAGE AT ${site.name.toUpperCase()}`,
    options: [
      { label: 'SIPHON FUEL', detail: '+24 fuel now', apply: (s) => { s.ship.fuel = Math.min(s.ship.fuelMax, s.ship.fuel + 24); } },
      { label: 'DEEP SAMPLE', detail: '+16 science', apply: (s) => { s.ship.science += 16; } },
    ],
  };
}
const UPGRADES = [
  { label: 'ION ENGINE II', detail: 'Thrust +22%, boost cheaper', apply: (s) => { s.ship.engine++; } },
  { label: 'DEEP SCANNER', detail: 'Scan radius +190', apply: (s) => { s.ship.scanner++; } },
  { label: 'AEGIS PLATING', detail: 'Hazard damage down, hull +25', apply: (s) => { s.ship.shield++; s.ship.hull = Math.min(100, s.ship.hull + 25); } },
  { label: 'AUX FUEL TANK', detail: 'Fuel capacity +35, refilled', apply: (s) => { s.ship.fuelMax += 35; s.ship.fuel += 35; } },
];
export function maybeOfferUpgrade(state) {
  const milestones = [45, 95, 160];
  const idx = milestones.findIndex((m, i) => state.ship.science >= m && state.upgradesTaken <= i);
  if (idx < 0 || state.choice) return;
  const a = UPGRADES[(idx * 2) % UPGRADES.length];
  const b = UPGRADES[(idx * 2 + 1) % UPGRADES.length];
  state.choice = { kind: 'upgrade', title: 'SCIENCE MILESTONE — CHOOSE AN UPGRADE', options: [a, b] };
}
export function resolveChoice(state, index) {
  if (!state.choice || !state.choice.options[index]) return false;
  const picked = state.choice.options[index];
  picked.apply(state);
  if (state.choice.kind === 'upgrade') { state.upgradesTaken++; state.audio?.upgradeFanfare(); }
  else state.audio?.uiClick();
  appendDiscoveryLog(state, `CHOICE MADE — ${picked.label}: ${picked.detail}.`, '#c77dff');
  state.choice = null;
  maybeOfferUpgrade(state);
  return true;
}
export function updateExpeditionEvents(state, dt) {
  state.eventTimer -= dt;
  if (state.eventTimer > 0 || state.mode !== 'playing') return;
  state.eventTimer = 26 + Math.random() * 18;
  const hidden = state.sites.filter((s) => !s.revealed);
  const roll = Math.random();
  if (roll < 0.45 && hidden.length) {
    const site = hidden[Math.floor(Math.random() * hidden.length)];
    site.revealed = true;
    state.target = site;
    appendDiscoveryLog(state, `DISTRESS SIGNAL — a beacon wakes near ${site.name}. Course plotted.`, '#ff9f9f');
  } else if (roll < 0.75) {
    state.ship.scrap += 8;
    appendDiscoveryLog(state, 'COMET TRAIL CROSSED — scooped +8 scrap from the dust.', '#a8f0ff');
  } else {
    state.ship.fuel = Math.min(state.ship.fuelMax, state.ship.fuel + 10);
    appendDiscoveryLog(state, 'SOLAR SAIL GLINT — collectors sip +10 fuel.', '#ffe3b3');
  }
}
export function checkExpeditionEnd(state) {
  if (state.mode !== 'playing') return;
  const ship = state.ship;
  const homeDist = Math.hypot(ship.x, ship.y);
  if (state.surveyedCount >= 8 && homeDist < 150) return endExpedition(state, true, 'You surveyed 8 sites and brought the charts home.');
  if (ship.hull <= 0) return endExpedition(state, false, 'The hull gave out among the stars.');
  if (state.sol >= 12) return endExpedition(state, false, 'Sol 12 closed the survey window.');
  if (ship.fuel <= 0 && ship.speed < 18 && homeDist > 220) {
    return endExpedition(state, false, 'Stranded: tanks dry, far from Hearth Station.');
  }
}
function endExpedition(state, won, reason) {
  state.mode = won ? 'won' : 'lost';
  state.endReason = reason;
  state.score = Math.round(state.ship.science * 10 + state.surveyedCount * 250
    + state.ship.scrap * 6 + state.ship.hull * 2 + (won ? 1500 : 0));
  appendDiscoveryLog(state, won ? 'EXPEDITION COMPLETE — charts delivered.' : 'EXPEDITION LOST.', won ? '#8be9b0' : '#ff7b72');
}
