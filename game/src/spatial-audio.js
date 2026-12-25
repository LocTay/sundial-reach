// Pure Web Audio API procedural soundscape: dynamic trade-wind & ocean surf ambience, crystalline shard chimes, and brass relay chords.

export function createProceduralSoundscape() {
  let ctx = null;
  let windGain = null;
  let windFilter = null;
  let started = false;

  function ensureStarted() {
    if (started) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const out = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        out[i] = (b0 + b1 + b2 + white * 0.015) * 0.35;
      }

      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;

      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 0.85;

      windGain = ctx.createGain();
      windGain.gain.value = 0.045;

      src.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      src.start();
      started = true;
    } catch {
      started = false;
    }
  }

  function playTone(freq, duration, delay = 0, type = 'sine', peak = 0.09) {
    if (!started || !ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
  }

  const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  let chimeCursor = 0;

  function playShardChime(step) {
    if (!started) return;
    const idx = step !== undefined ? step : chimeCursor++;
    const base = pentatonic[idx % pentatonic.length];
    playTone(base, 0.42, 0, 'triangle', 0.08);
    playTone(base * 1.5, 0.55, 0.06, 'sine', 0.06);
  }

  function playRelayAlignedChord(count = 1) {
    if (!started) return;
    const root = 261.63 * (1 + (count - 1) * 0.06);
    [1, 1.25, 1.5, 2.0].forEach((mult, idx) => {
      playTone(root * mult, 1.4, idx * 0.09, 'triangle', 0.09);
    });
  }

  function playCairnDiscovery() {
    if (!started) return;
    playTone(392.0, 0.5, 0, 'triangle', 0.08);
    playTone(587.33, 0.65, 0.08, 'triangle', 0.08);
    playTone(783.99, 0.85, 0.16, 'sine', 0.07);
  }

  return {
    unlock: ensureStarted,
    playShardChime,
    playRelayChord: playRelayAlignedChord,
    playRelayAlignedChord,
    playCairnDiscovery,
    updateAmbience(playerState) {
      if (!started || !ctx || !windGain || !windFilter) return;
      const rawSpeed = playerState.horizontalSpeed ?? playerState.speed ?? 0;
      const spd = Math.min(1, rawSpeed / 42);
      const alt = Math.min(1, Math.max(0, playerState.y) / 70);
      windFilter.frequency.setTargetAtTime(280 + spd * 460 + alt * 260, ctx.currentTime, 0.15);
      windGain.gain.setTargetAtTime(0.035 + spd * 0.055, ctx.currentTime, 0.15);
    },
  };
}
