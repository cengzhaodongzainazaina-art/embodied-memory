// Gentle Web Audio API procedural sound effects (kalimba / wooden card-table tones)

let audioCtx: AudioContext | null = null;
let isMuted = false;

function getContext(): AudioContext | null {
  if (isMuted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setAudioMuted(muted: boolean): void {
  isMuted = muted;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.08,
  delay = 0
): void {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

// Pentatonic notes (C5, D5, E5, G5, A5, C6, D6) for pleasant rising combo feedback
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export function playCardDeal(): void {
  const jitter = 0.96 + Math.random() * 0.08;
  playTone(320 * jitter, 0.08, 'sine', 0.045);
}

export function playCardFlip(): void {
  playTone(440, 0.07, 'triangle', 0.05);
  playTone(580, 0.06, 'sine', 0.035, 0.03);
}

export function playRemember(streak: number): void {
  const idx = Math.min(Math.max(0, streak - 1), PENTATONIC.length - 1);
  const root = PENTATONIC[idx];
  playTone(root, 0.22, 'triangle', 0.09);
  playTone(root * 1.5, 0.18, 'sine', 0.04, 0.04);
}

export function playForget(): void {
  playTone(235, 0.14, 'triangle', 0.065);
  playTone(196, 0.2, 'sine', 0.055, 0.07);
}

export function playRoundClear(): void {
  playTone(523.25, 0.18, 'triangle', 0.07, 0);
  playTone(659.25, 0.18, 'triangle', 0.07, 0.08);
  playTone(783.99, 0.28, 'triangle', 0.08, 0.16);
}

export function playVictory(): void {
  playTone(523.25, 0.2, 'triangle', 0.08, 0);
  playTone(659.25, 0.2, 'triangle', 0.08, 0.09);
  playTone(783.99, 0.22, 'triangle', 0.08, 0.18);
  playTone(1046.5, 0.42, 'triangle', 0.09, 0.28);
}

export function playDefeat(): void {
  playTone(311.13, 0.22, 'triangle', 0.07, 0);
  playTone(261.63, 0.24, 'triangle', 0.065, 0.14);
  playTone(220.0, 0.36, 'sine', 0.06, 0.28);
}
