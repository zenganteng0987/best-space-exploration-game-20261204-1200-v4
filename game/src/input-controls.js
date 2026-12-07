// Keyboard and mouse input: thrust keys, scan, survey, route plotting.
import { choiceCardRects, nearestSiteForClick } from './hud-panels.js';

export function createInputState() {
  return {
    up: false, down: false, left: false, right: false,
    boost: false, brake: false, survey: false,
  };
}
const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'boost', ShiftRight: 'boost', KeyX: 'brake', KeyE: 'survey',
};
export function attachInputControls(state, canvas, actions) {
  const input = state.input;
  window.addEventListener('keydown', (event) => {
    state.audio?.unlock();
    const mapped = KEYMAP[event.code];
    if (mapped) { input[mapped] = true; event.preventDefault(); }
    if (event.repeat) return;
    if (event.code === 'Space') { actions.scan(); event.preventDefault(); }
    else if (event.code === 'KeyP' || event.code === 'Escape') actions.togglePause();
    else if (event.code === 'KeyH') actions.toggleHelp();
    else if (event.code === 'KeyM') actions.toggleMute();
    else if (event.code === 'KeyR') actions.restart();
    else if (event.code === 'Digit1') actions.choose(0);
    else if (event.code === 'Digit2') actions.choose(1);
  });
  window.addEventListener('keyup', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) input[mapped] = false;
  });
  window.addEventListener('blur', () => {
    for (const key of Object.keys(input)) input[key] = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    state.audio?.unlock();
    const point = canvasPoint(canvas, event);
    handleCanvasClick(state, point, actions);
  });
}
export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}
export function handleCanvasClick(state, point, actions) {
  if (state.mode === 'won' || state.mode === 'lost') { actions.restart(); return; }
  if (state.choice) {
    const rects = choiceCardRects();
    const idx = rects.findIndex((r) => point.x >= r.x && point.x <= r.x + r.w
      && point.y >= r.y && point.y <= r.y + r.h);
    if (idx >= 0) { actions.choose(idx); return; }
  }
  const worldX = point.x + state.camera.x;
  const worldY = point.y + state.camera.y;
  const site = nearestSiteForClick(state, worldX, worldY);
  if (site) actions.plotRoute(site);
  else actions.dropWaypoint(worldX, worldY);
}
