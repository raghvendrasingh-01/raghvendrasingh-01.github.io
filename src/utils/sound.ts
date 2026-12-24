let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let enabled = true;
let lastTickAt = 0;
let lastCrumpleAt = 0;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.9, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
    } catch {
      return null;
    }
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

if (typeof window !== "undefined") {
  const unlockEvents = [
    "pointerdown",
    "mousedown",
    "keydown",
    "touchstart",
    "click",
  ] as const;

  const removeUnlockListeners = () => {
    unlockEvents.forEach((evt) => {
      window.removeEventListener(evt, unlockAudio, true);
    });
  };

  const unlockAudio = () => {
    if (!enabled) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === "running") {
      removeUnlockListeners();
      return;
    }
    ctx
      .resume()
      .then(() => {
        if (ctx.state === "running") {
          removeUnlockListeners();
        }
      })
      .catch(() => {});
  };

  unlockEvents.forEach((evt) => {
    window.addEventListener(evt, unlockAudio, {
      passive: true,
      capture: true,
    });
  });

  ensureAudioContext();
}

function withRunningAudio(
  fn: (ctx: AudioContext, dest: AudioNode) => void
): void {
  if (!enabled) return;
  const ctx = ensureAudioContext();
  if (!ctx || !masterGain) return;
  const dest = masterGain;
  if (ctx.state === "running") {
    fn(ctx, dest);
    return;
  }
  ctx
    .resume()
    .then(() => {
      if (enabled && ctx.state === "running") {
        fn(ctx, dest);
      }
    })
    .catch(() => {});
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.4);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(next: boolean): void {
  enabled = next;
  if (next) {
    const ctx = ensureAudioContext();
    if (ctx) {
      playClickChime();
    }
  }
}

export function playHoverTick(): void {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastTickAt < 45) return;
  lastTickAt = nowMs;

  withRunningAudio((ctx, dest) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(1260, now + 0.032);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.042);
  });
}

export function playClickChime(): void {
  if (!enabled) return;

  withRunningAudio((ctx, dest) => {
    const now = ctx.currentTime;
    const freqs = [587.33, 880];

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.04;

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(start);
      osc.stop(start + 0.14);
    });
  });
}

export function playCommandBeep(): void {
  if (!enabled) return;

  withRunningAudio((ctx, dest) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(784, now + 0.05);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.075);
  });
}

export function playPortalTransition(): void {
  if (!enabled) return;

  withRunningAudio((ctx, dest) => {
    const now = ctx.currentTime;
    const freqs = [329.63, 493.88];

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.045;

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, start + 0.15);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(start);
      osc.stop(start + 0.19);
    });
  });
}

export function playPaperCrumple(
  mode: "black" | "white",
  intensity = 1
): void {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastCrumpleAt < 240) return;
  lastCrumpleAt = nowMs;

  withRunningAudio((ctx, dest) => {
    const now = ctx.currentTime;
    const clamped = Math.min(1, Math.max(0.35, intensity));
    const buffer = getNoiseBuffer(ctx);
    const isWhite = mode === "white";
    const crackleCount = 6;

    for (let i = 0; i < crackleCount; i++) {
      const ratio = i / (crackleCount - 1);
      const start = now + i * 0.028 + Math.random() * 0.012;
      const duration = 0.042 + Math.random() * 0.028;

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      const baseFreq = isWhite
        ? 1200 + ratio * 3100
        : 3500 - ratio * 2350;
      filter.frequency.setValueAtTime(
        baseFreq + (Math.random() - 0.5) * 320,
        start
      );
      filter.Q.setValueAtTime(2.6 + Math.random() * 2.2, start);

      const gain = ctx.createGain();
      const peak = (0.065 + Math.random() * 0.03) * clamped;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      const offset = Math.random() * Math.max(0.01, buffer.duration - duration);
      src.start(start, offset, duration + 0.01);
    }

    const sweepOsc = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweepOsc.type = isWhite ? "triangle" : "sine";

    if (isWhite) {
      sweepOsc.frequency.setValueAtTime(220, now);
      sweepOsc.frequency.exponentialRampToValueAtTime(580, now + 0.19);
    } else {
      sweepOsc.frequency.setValueAtTime(135, now);
      sweepOsc.frequency.exponentialRampToValueAtTime(42, now + 0.21);
    }

    sweepGain.gain.setValueAtTime(0.0001, now);
    sweepGain.gain.linearRampToValueAtTime(0.06 * clamped, now + 0.025);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    sweepOsc.connect(sweepGain);
    sweepGain.connect(dest);

    sweepOsc.start(now);
    sweepOsc.stop(now + 0.23);
  });
}

interface AmbientVoice {
  generation: number;
  oscs: OscillatorNode[];
  lfo: OscillatorNode;
  lfoGain: GainNode;
  filter: BiquadFilterNode;
  gain: GainNode;
}

const AMBIENT_PROFILES: ReadonlyArray<{
  freqs: readonly number[];
  types: readonly OscillatorType[];
  detunes: readonly number[];
  cutoff: number;
  lfoHz: number;
  lfoDepth: number;
  level: number;
}> = [
  {
    freqs: [73.42, 110.0, 146.83, 185.0],
    types: ["sine", "triangle", "sine", "sine"],
    detunes: [-6, 4, -3, 7],
    cutoff: 420,
    lfoHz: 0.14,
    lfoDepth: 110,
    level: 0.11,
  },
  {
    freqs: [87.31, 130.81, 174.61, 220.0],
    types: ["sine", "sine", "triangle", "sine"],
    detunes: [-5, 5, -4, 6],
    cutoff: 540,
    lfoHz: 0.18,
    lfoDepth: 130,
    level: 0.1,
  },
  {
    freqs: [65.41, 98.0, 146.83, 246.94],
    types: ["triangle", "sine", "sine", "sine"],
    detunes: [-7, 3, -5, 5],
    cutoff: 480,
    lfoHz: 0.12,
    lfoDepth: 100,
    level: 0.1,
  },
];

let activeAmbient: AmbientVoice | null = null;
let ambientGen = 0;

function teardownAmbientVoice(voice: AmbientVoice, fadeSec: number): void {
  const ctx = audioCtx;
  if (!ctx) return;
  const now = ctx.currentTime;
  try {
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setValueAtTime(
      Math.max(0.0001, voice.gain.gain.value),
      now
    );
    voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
  } catch {}
  const stopAtMs = Math.ceil((fadeSec + 0.05) * 1000);
  window.setTimeout(() => {
    voice.oscs.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {}
    });
    try {
      voice.lfo.stop();
      voice.lfo.disconnect();
    } catch {}
    try {
      voice.lfoGain.disconnect();
      voice.filter.disconnect();
      voice.gain.disconnect();
    } catch {}
  }, stopAtMs);
}

export function stopAmbientSynth(): void {
  ambientGen += 1;
  if (!activeAmbient) return;
  const voice = activeAmbient;
  activeAmbient = null;
  teardownAmbientVoice(voice, 0.26);
}

export function isAmbientSynthPlaying(): boolean {
  return activeAmbient !== null;
}

export function startAmbientSynth(trackIndex: number): boolean {
  const ctx = ensureAudioContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  if (activeAmbient) {
    teardownAmbientVoice(activeAmbient, 0.18);
    activeAmbient = null;
  }

  const gen = ++ambientGen;
  const profile =
    AMBIENT_PROFILES[
      ((trackIndex % AMBIENT_PROFILES.length) + AMBIENT_PROFILES.length) %
        AMBIENT_PROFILES.length
    ];

  const now = ctx.currentTime;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(profile.cutoff, now);
  filter.Q.setValueAtTime(0.9, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(profile.level, now + 0.45);

  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(profile.lfoHz, now);
  const lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(profile.lfoDepth, now);
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);

  const oscs = profile.freqs.map((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = profile.types[i] || "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.setValueAtTime(profile.detunes[i] || 0, now);
    osc.connect(filter);
    osc.start(now);
    return osc;
  });

  lfo.start(now);
  filter.connect(gain);
  gain.connect(ctx.destination);

  activeAmbient = {
    generation: gen,
    oscs,
    lfo,
    lfoGain,
    filter,
    gain,
  };
  return true;
}
