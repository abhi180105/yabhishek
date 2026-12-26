import type { ContactLink } from '../data/personal';

export interface ContactToneProfile {
  hoverFreq: number;
  clickFreq: number;
  clickHarmonic: number;
}

/**
 * Refined pentatonic/harmonic micro-frequencies per contact channel so each
 * link has a subtly distinct ceramic-detent pitch without sounding loud or gimmicky.
 */
export const CONTACT_TONE_PROFILES: Record<ContactLink['id'], ContactToneProfile> = {
  email: { hoverFreq: 659.25, clickFreq: 523.25, clickHarmonic: 783.99 },
  github: { hoverFreq: 739.99, clickFreq: 587.33, clickHarmonic: 880.0 },
  linkedin: { hoverFreq: 830.61, clickFreq: 659.25, clickHarmonic: 987.77 },
  resume: { hoverFreq: 987.77, clickFreq: 783.99, clickHarmonic: 1174.66 },
};

const STORAGE_KEY = 'portfolio-contact-sfx';
const HOVER_COOLDOWN_MS = 75;

let sharedCtx: AudioContext | null = null;
let lastHoverTimeMs = 0;

export function getContactToneProfile(id: ContactLink['id']): ContactToneProfile {
  return CONTACT_TONE_PROFILES[id] ?? CONTACT_TONE_PROFILES.email;
}

export function shouldTriggerHoverSound(
  nowMs: number,
  lastMs: number,
  cooldownMs: number = HOVER_COOLDOWN_MS
): boolean {
  return nowMs - lastMs >= cooldownMs;
}

export function readContactSoundPreference(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'off') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveContactSoundPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function getAudioContext(allowCreate: boolean): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx && allowCreate) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      sharedCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  return sharedCtx;
}

/**
 * Unlocks the shared AudioContext silently on an explicit user gesture so
 * subsequent hovers can play crisp tactile feedback with zero autoplay warnings.
 */
export function unlockContactAudio(): void {
  const ctx = getAudioContext(true);
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function playContactHoverSound(id: ContactLink['id'], enabled: boolean): void {
  if (!enabled) return;
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (!shouldTriggerHoverSound(nowMs, lastHoverTimeMs)) return;

  const ctx = getAudioContext(false);
  if (!ctx || ctx.state !== 'running') return;
  lastHoverTimeMs = nowMs;

  const profile = getContactToneProfile(id);
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(profile.hoverFreq, now);
  osc.frequency.exponentialRampToValueAtTime(profile.hoverFreq * 1.12, now + 0.045);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.028, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

export function playContactClickSound(id: ContactLink['id'], enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  if (ctx.state !== 'running') return;

  const profile = getContactToneProfile(id);
  const now = ctx.currentTime;

  const scheduleTone = (freq: number, delay: number, duration: number, peak: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + delay);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + delay + duration);

    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.linearRampToValueAtTime(peak, now + delay + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + duration + 0.01);
  };

  scheduleTone(profile.clickFreq, 0, 0.085, 0.042);
  scheduleTone(profile.clickHarmonic, 0.032, 0.125, 0.026);
}
