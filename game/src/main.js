// STARLIGHT PROSPECT — bootstrap, game state and the main loop.
import { generateStarSystem } from './world-gen.js';
import { createShipState, applyThrustAndDrift } from './ship-physics.js';
import {
  drawSpaceBackdrop, drawAllSites, drawRouteLine, drawWaypointMarker,
  drawScanPulse, drawVignette,
} from './render-space.js';
import {
  drawProspectorShip, drawDriftVector, spawnThrustParticles, updateAndDrawParticles,
} from './render-ship.js';
import { drawHudPanels } from './hud-panels.js';
import {
  appendDiscoveryLog, fireScanPulse, updateScanPulse, updateSurveyProgress,
  updateExpeditionEvents, checkExpeditionEnd, resolveChoice,
} from './discoveries.js';
import { createInputState, attachInputControls } from './input-controls.js';
import { createAudioSynth } from './audio-synth.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

export function createExpeditionState() {
  const sites = generateStarSystem(20261207);
  const state = {
    mode: 'playing', helpOpen: false, time: 0, sol: 1,
    sites, ship: createShipState(), input: createInputState(),
    camera: { x: 0, y: 0 }, particles: [], particleAcc: 0,
    log: [], pendingLog: [], target: sites[1], waypoint: null,
    scan: null, scanCooldown: 0, survey: null, nearSite: null,
    surveyedCount: 0, banner: null, choice: null, upgradesTaken: 0,
    eventTimer: 30, hazardLevel: 0, score: 0, endReason: '',
    audio: createAudioSynth(), lastSlingshotNote: -9, lastAlarm: -9,
  };
  appendDiscoveryLog(state, 'Undocked from Hearth Station. Charts are blank beyond the Inner Reach.', '#cfeeff');
  appendDiscoveryLog(state, `Course plotted: ${sites[1].name} (+${sites[1].science} science).`, '#ffd166');
  appendDiscoveryLog(state, 'SPACE to scan · fly close to survey · Outer Dark pays triple.', '#7fe7ff');
  updateCamera(state, true);
  return state;
}
let state = createExpeditionState();

export function updateCamera(s, snap = false) {
  const wantX = s.ship.x - 470 + s.ship.vx * 0.35;
  const wantY = s.ship.y - 360 + s.ship.vy * 0.35;
  if (snap) { s.camera.x = wantX; s.camera.y = wantY; return; }
  s.camera.x += (wantX - s.camera.x) * 0.06;
  s.camera.y += (wantY - s.camera.y) * 0.06;
}
function flushPendingLog() {
  for (const [text, color] of state.pendingLog) appendDiscoveryLog(state, text, color);
  state.pendingLog.length = 0;
}
export function stepExpedition(dt) {
  if (state.mode !== 'playing' || state.helpOpen) return;
  state.time += dt;
  state.sol += dt / 55; // one Sol ≈ 55 seconds; window closes at Sol 12
  if (!state.choice) {
    applyThrustAndDrift(state, state.input, dt);
    updateSurveyProgress(state, dt, state.input);
    updateExpeditionEvents(state, dt);
  }
  spawnThrustParticles(state, dt);
  updateScanPulse(state, dt);
  flushPendingLog();
  updateCamera(state);
  checkExpeditionEnd(state);
}
export function renderExpedition(dt) {
  drawSpaceBackdrop(ctx, state);
  drawRouteLine(ctx, state);
  drawWaypointMarker(ctx, state);
  drawAllSites(ctx, state);
  drawScanPulse(ctx, state);
  updateAndDrawParticles(ctx, state, state.mode === 'playing' ? dt : 0);
  drawDriftVector(ctx, state);
  drawProspectorShip(ctx, state);
  drawVignette(ctx, state);
  drawHudPanels(ctx, state);
}
const actions = {
  scan() { fireScanPulse(state); },
  togglePause() {
    if (state.mode === 'playing') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'playing';
  },
  toggleHelp() { state.helpOpen = !state.helpOpen; },
  toggleMute() {
    const muted = state.audio.toggleMute();
    appendDiscoveryLog(state, muted ? 'Audio muted (M).' : 'Audio on (M).', '#9fd8ef');
  },
  restart() {
    const audio = state.audio;
    Object.assign(state, createExpeditionState());
    state.audio = audio;
  },
  choose(index) { resolveChoice(state, index); },
  plotRoute(site) {
    state.target = site; state.waypoint = null;
    state.audio.uiClick();
    appendDiscoveryLog(state, `Course plotted: ${site.name}.`, '#ffd166');
  },
  dropWaypoint(x, y) {
    state.waypoint = { x, y }; state.target = null;
    state.audio.uiClick();
    appendDiscoveryLog(state, 'Waypoint dropped in open space.', '#7fe7ff');
  },
};
attachInputControls(state, canvas, actions);

function exposePlaytestState() {
  window.__starlight = {
    get x() { return Math.round(state.ship.x); },
    get y() { return Math.round(state.ship.y); },
    get fuel() { return Math.round(state.ship.fuel * 10) / 10; },
    get science() { return state.ship.science; },
    get surveyed() { return state.surveyedCount; },
    get mode() { return state.mode; },
    get speed() { return Math.round(state.ship.speed); },
    get vx() { return Math.round(state.ship.vx); },
    get vy() { return Math.round(state.ship.vy); },
    get cameraX() { return Math.round(state.camera.x); },
    get cameraY() { return Math.round(state.camera.y); },
    get scanning() { return Boolean(state.scan); },
    get target() { return state.target ? state.target.name : null; },
    get logLines() { return state.log.length; },
  };
}
exposePlaytestState();

let lastTimestamp = performance.now();
function mainLoop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  stepExpedition(dt);
  renderExpedition(dt);
  requestAnimationFrame(mainLoop);
}
requestAnimationFrame(mainLoop);
