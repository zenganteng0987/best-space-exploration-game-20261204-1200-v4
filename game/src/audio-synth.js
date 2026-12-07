// Generative WebAudio: thrust hum, scan ping, discovery chime, alarms.
export function createAudioSynth() {
  let ctx = null, master = null, muted = false, lastThrust = 0;
  function ensureAudio() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.32;
    master.connect(ctx.destination);
    return true;
  }
  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ensureAudio() || muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock() { ensureAudio(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.32;
      return muted;
    },
    get muted() { return muted; },
    thrust(boosting) {
      const now = performance.now();
      if (now - lastThrust < 140) return;
      lastThrust = now;
      tone(boosting ? 72 : 54, 0.16, 'sawtooth', 0.045, boosting ? 96 : 62);
    },
    scanPing() { tone(880, 0.7, 'sine', 0.16, 1320); tone(440, 0.9, 'sine', 0.07, 660, 0.08); },
    discoveryChime() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, null, i * 0.09)); },
    alarm() { tone(220, 0.28, 'square', 0.08, 185); },
    upgradeFanfare() { [392, 523, 659].forEach((f, i) => tone(f, 0.45, 'triangle', 0.15, null, i * 0.1)); },
    uiClick() { tone(660, 0.08, 'triangle', 0.08); },
  };
}
