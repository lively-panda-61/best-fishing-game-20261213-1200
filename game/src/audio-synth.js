// Every sound in Lantern Tide is synthesised live with WebAudio — waves,
// cast, splash, bite, reel clicks, the snap, the coin chime. No audio
// files, nothing fetched. Audio starts on the first user gesture, as
// browsers require, and M toggles it.

let ctx = null;
let master = null;
let muted = false;
let wavesStarted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startWaves();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

export function isMuted() {
  return muted;
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// A slow wash of harbour water under everything.
function startWaves() {
  if (wavesStarted || !ctx) return;
  wavesStarted = true;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(4);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(gain.gain);
  source.connect(filter).connect(gain).connect(master);
  source.start();
  lfo.start();
}

function tone({ freq, endFreq, type = 'sine', seconds = 0.18, gain = 0.16, delay = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + seconds);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function noiseBurst({ seconds = 0.25, gain = 0.14, freq = 900, q = 0.8, delay = 0, sweepTo = null }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(seconds + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + seconds);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  source.connect(filter).connect(g).connect(master);
  source.start(t0);
  source.stop(t0 + seconds + 0.05);
}

export const sounds = {
  cast() {
    noiseBurst({ seconds: 0.42, gain: 0.1, freq: 500, sweepTo: 1800, q: 2.2 });
  },
  splash(big = false) {
    noiseBurst({ seconds: big ? 0.5 : 0.3, gain: big ? 0.22 : 0.13, freq: 1100, sweepTo: 380, q: 0.7 });
    tone({ freq: 320, endFreq: 140, seconds: 0.16, gain: 0.05 });
  },
  nibble() {
    tone({ freq: 740, endFreq: 560, seconds: 0.09, gain: 0.07 });
  },
  bite() {
    tone({ freq: 980, endFreq: 1500, type: 'triangle', seconds: 0.14, gain: 0.18 });
    noiseBurst({ seconds: 0.22, gain: 0.16, freq: 1400, sweepTo: 500 });
  },
  hook(perfect = false) {
    tone({ freq: perfect ? 880 : 660, endFreq: perfect ? 1320 : 880, type: 'triangle', seconds: 0.16, gain: 0.16 });
  },
  reelClick() {
    noiseBurst({ seconds: 0.03, gain: 0.045, freq: 2600, q: 4 });
  },
  strain() {
    tone({ freq: 190, endFreq: 240, type: 'sawtooth', seconds: 0.12, gain: 0.035 });
  },
  snap() {
    noiseBurst({ seconds: 0.1, gain: 0.24, freq: 3200, sweepTo: 900, q: 1.4 });
    tone({ freq: 1400, endFreq: 300, seconds: 0.22, gain: 0.1, delay: 0.02 });
  },
  landed() {
    tone({ freq: 523, type: 'triangle', seconds: 0.16, gain: 0.15 });
    tone({ freq: 659, type: 'triangle', seconds: 0.16, gain: 0.15, delay: 0.1 });
    tone({ freq: 784, type: 'triangle', seconds: 0.26, gain: 0.16, delay: 0.2 });
  },
  coins() {
    tone({ freq: 1568, seconds: 0.09, gain: 0.1, delay: 0.32 });
    tone({ freq: 2093, seconds: 0.16, gain: 0.1, delay: 0.4 });
  },
  buy() {
    tone({ freq: 1047, seconds: 0.1, gain: 0.12 });
    tone({ freq: 1568, seconds: 0.18, gain: 0.12, delay: 0.08 });
  },
  denied() {
    tone({ freq: 220, endFreq: 180, type: 'square', seconds: 0.14, gain: 0.05 });
  },
};
