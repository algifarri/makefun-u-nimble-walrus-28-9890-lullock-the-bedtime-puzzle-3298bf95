// The sound: nothing but soft tones the browser itself sings. A low two-note pad hums
// quietly underneath, a single soft chime sounds when a ring settles, and the whole of it
// fades toward near-silence as the night dims. No audio files, no network.
import { SOUND } from './config.js';

export function createSound() {
  return {
    context: null,
    master: null,
    padOscillators: [],
    started: false,
    volume: SOUND.masterStart,
  };
}

/** Begin the pad. Only called from a real gesture (click or key), so autoplay allows it. */
export function startSound(sound) {
  if (sound.started) return;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = SOUND.masterStart;
    master.connect(context.destination);
    // Two slow sine voices a fifth apart, through one gentle lowpass, barely there.
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.connect(master);
    const voices = [110, 164.81, 220];
    const oscillators = voices.map((frequency, index) => {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      const voiceGain = context.createGain();
      voiceGain.gain.value = index === 2 ? 0.16 : 0.3;
      oscillator.connect(voiceGain);
      voiceGain.connect(filter);
      oscillator.start();
      return oscillator;
    });
    sound.context = context;
    sound.master = master;
    sound.padOscillators = oscillators;
    sound.started = true;
  } catch {
    // No audio device, or the browser said no: the game stays silent and still plays.
    sound.started = false;
  }
}

/** Let the pad follow the night: quieter as the puzzle settles. */
export function setSoundProgress(sound, progress) {
  if (!sound.started || !sound.master) return;
  const target = SOUND.masterStart + (SOUND.masterEnd - SOUND.masterStart) * progress;
  sound.volume = target;
  sound.master.gain.setTargetAtTime(target, sound.context.currentTime, 1.2);
}

/** One soft chime when a ring settles: a high sine that fades out over three seconds. */
export function playSettleChime(sound) {
  if (!sound.started || !sound.context || !sound.master) return;
  try {
    const context = sound.context;
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = 659.25;
    const gain = context.createGain();
    const now = context.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3);
    oscillator.connect(gain);
    gain.connect(sound.master);
    oscillator.start(now);
    oscillator.stop(now + 3.2);
  } catch {
    // A chime that cannot sound is simply skipped.
  }
}

/** Stop every voice, for a fresh night. */
export function stopSound(sound) {
  if (!sound.started) return;
  try {
    for (const oscillator of sound.padOscillators) oscillator.stop();
    sound.context.close();
  } catch {
    // Already stopped.
  }
  sound.context = null;
  sound.master = null;
  sound.padOscillators = [];
  sound.started = false;
}
