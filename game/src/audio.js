// Procedural Web Audio soundscape: soft ocean surf, wind rush scaled to speed, footsteps, and harmonic relay chimes.

export function createAudioEngine() {
  let ctx = null;
  let windGain = null;
  let windFilter = null;
  let initialized = false;
  let stepAccum = 0;

  function init() {
    if (initialized) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();

      // Filtered noise buffer for ocean surf & wind rush
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.4;

      windGain = ctx.createGain();
      windGain.gain.value = 0.03;

      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      noise.start();
      initialized = true;
    } catch {
      // Ignore audio errors in headless environments
    }
  }

  function playChord(notes, duration = 0.75, gainPeak = 0.08) {
    if (!ctx) return;
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      g.gain.setValueAtTime(0.0001, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(gainPeak, now + idx * 0.06 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + duration);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + duration + 0.05);
    });
  }

  function playEffect(kind) {
    if (!ctx) return;
    if (kind === 'relay') playChord([293.66, 440, 587.33, 739.99, 880], 1.25, 0.09);
    else if (kind === 'cairn') playChord([392, 493.88, 587.33], 0.85, 0.07);
    else if (kind === 'shard') playChord([659.25, 880, 1174.66], 0.45, 0.06);
    else if (kind === 'discover') playChord([329.63, 440, 659.25], 0.95, 0.06);
    else if (kind === 'jump') playChord([220, 330], 0.16, 0.04);
    else if (kind === 'mount') playChord([261.63, 392], 0.25, 0.06);
  }

  function update(dt, player) {
    if (!initialized || !ctx || !windGain || !windFilter) return;
    const targetGain = 0.025 + Math.min(0.11, player.speed * 0.0022) + (player.gliding ? 0.045 : 0);
    const targetFreq = 260 + player.speed * 18 + (player.gliding ? 320 : 0);
    windGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.12);
    windFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.12);

    // Subtle soft footstep cadence when walking on land
    if (!player.mounted && player.grounded && player.speed > 2.5) {
      stepAccum += player.speed * dt;
      if (stepAccum > 4.2) {
        stepAccum = 0;
        playChord([115 + Math.random() * 25], 0.06, 0.018);
      }
    }
  }

  return { init, playEffect, update };
}
