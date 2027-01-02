// Small synthesized sound effects using WebAudio — no audio files needed.
let audioContext: AudioContext | null = null;
let lastShootAt = 0;

// The main app uses the original "soundMuted" key. The standalone battle
// page points this at its own prefixed key so the two never share state.
let mutedStorageKey = "soundMuted";

export function setSoundStorageKey(key: string) {
  mutedStorageKey = key;
}

export function isMuted() {
  return localStorage.getItem(mutedStorageKey) === "true";
}

export function setMuted(muted: boolean) {
  localStorage.setItem(mutedStorageKey, String(muted));
}

function context() {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  if (audioContext.state === "suspended") {
    void audioContext.resume();
  }
  return audioContext;
}

function tone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  slideTo?: number,
  delay = 0
) {
  if (isMuted()) return;
  try {
    const ctx = context();
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) {
      oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    }
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  } catch {
    // Audio is optional; never break the game for it.
  }
}

function noise(duration: number, volume: number, delay = 0) {
  if (isMuted()) return;
  try {
    const ctx = context();
    const start = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  } catch {
    // ignore
  }
}

export const sounds = {
  shoot() {
    const now = performance.now();
    if (now - lastShootAt < 90) return;
    lastShootAt = now;
    tone(880, 0.08, "square", 0.03, 440);
  },
  explosion() {
    noise(0.25, 0.12);
    tone(160, 0.25, "sawtooth", 0.06, 50);
  },
  hurt() {
    tone(220, 0.3, "sawtooth", 0.1, 80);
    noise(0.2, 0.08);
  },
  special() {
    tone(440, 0.15, "triangle", 0.08, 880);
    tone(660, 0.2, "triangle", 0.08, 1320, 0.1);
  },
  pickup() {
    tone(784, 0.1, "sine", 0.08);
    tone(1047, 0.15, "sine", 0.08, undefined, 0.08);
  },
  coin() {
    tone(988, 0.08, "square", 0.04);
    tone(1319, 0.18, "square", 0.04, undefined, 0.07);
  },
  bossWin() {
    [523, 659, 784, 1047].forEach((f, i) =>
      tone(f, 0.22, "triangle", 0.09, undefined, i * 0.13)
    );
  },
  treasure() {
    [659, 784, 988, 1319].forEach((f, i) =>
      tone(f, 0.18, "sine", 0.08, undefined, i * 0.1)
    );
  },
  record() {
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      tone(f, 0.25, "triangle", 0.09, undefined, i * 0.12)
    );
  },
  check() {
    tone(660, 0.09, "sine", 0.07, 990);
  },
  uncheck() {
    tone(520, 0.09, "sine", 0.05, 380);
  },
  missionDone() {
    [523, 659, 784].forEach((f, i) =>
      tone(f, 0.2, "triangle", 0.08, undefined, i * 0.12)
    );
  },
};
