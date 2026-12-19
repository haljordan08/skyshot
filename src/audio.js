// All sound is synthesized with the Web Audio API, so the game ships with
// zero audio assets and no licensing questions.
let ac = null;
let master = null;
let noiseBuffer = null;
let muted = false;

export function unlockAudio() {
  if (!ac) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      ac = new Ctor();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.35;
      master.connect(ac.destination);
    } catch {
      ac = null;
      return;
    }
  }
  if (ac.state === 'suspended') ac.resume();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.35;
  return muted;
}

export function setMuted(value) {
  muted = Boolean(value);
  if (master) master.gain.value = muted ? 0 : 0.35;
}

export function isMuted() {
  return muted;
}

function tone({ freq = 440, type = 'sine', dur = 0.1, vol = 0.5, slide = 0, delay = 0 }) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.08, vol = 0.3, delay = 0, freq = 1500 }) {
  if (!ac || muted) return;
  if (!noiseBuffer) {
    noiseBuffer = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t0 = ac.currentTime + delay;
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

export const sfx = {
  hit(crit) {
    tone({ freq: crit ? 880 : 620, type: 'triangle', dur: 0.09, vol: 0.5, slide: crit ? 420 : 200 });
    noise({ dur: 0.05, vol: 0.18, freq: 3200 });
    if (crit) tone({ freq: 1320, type: 'sine', dur: 0.14, vol: 0.28, delay: 0.03 });
  },
  miss() {
    noise({ dur: 0.06, vol: 0.22, freq: 900 });
  },
  decoy() {
    tone({ freq: 240, type: 'sawtooth', dur: 0.28, vol: 0.38, slide: -140 });
    tone({ freq: 180, type: 'square', dur: 0.22, vol: 0.18, delay: 0.05, slide: -80 });
  },
  escape() {
    tone({ freq: 320, type: 'square', dur: 0.06, vol: 0.1, slide: -120 });
  },
  combo(level) {
    for (let i = 0; i < 3; i++) {
      tone({ freq: 520 * Math.pow(1.26, i) * (1 + level * 0.08), type: 'triangle', dur: 0.09, vol: 0.3, delay: i * 0.05 });
    }
  },
  tick() {
    tone({ freq: 1000, type: 'square', dur: 0.04, vol: 0.12 });
  },
  go() {
    tone({ freq: 660, type: 'triangle', dur: 0.22, vol: 0.4, slide: 440 });
  },
  overtime() {
    tone({ freq: 440, type: 'sawtooth', dur: 0.18, vol: 0.25 });
    tone({ freq: 660, type: 'sawtooth', dur: 0.18, vol: 0.25, delay: 0.12 });
    tone({ freq: 880, type: 'sawtooth', dur: 0.3, vol: 0.25, delay: 0.24 });
  },
  end() {
    [880, 660, 520, 440].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.16, vol: 0.3, delay: i * 0.09 }));
  },
  select() {
    tone({ freq: 720, type: 'triangle', dur: 0.05, vol: 0.22 });
  },
  confirm() {
    [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.14, vol: 0.28, delay: i * 0.07 }));
  },
};
