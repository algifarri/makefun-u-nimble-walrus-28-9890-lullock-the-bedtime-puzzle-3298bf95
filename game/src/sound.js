// Lullock — the sound: everything is synthesised in the browser with the
// Web Audio API, so the app ships no audio files and makes no request.
// A low two-note pad hums underneath the session, a soft bell chimes when
// a verse settles, and the breathing cue swells with the breath. The master
// gain fades with every settled verse: the session literally quiets.
import { VOLUME_BREATH, VOLUME_PER_VERSE, VOLUME_START } from './config.js';

export function makeSound() {
  return {
    ctx: null,
    master: null,
    padGain: null,
    breathGain: null,
    on: true,
    started: false,
  };
}

/** Create the audio graph. Called only from a user gesture (a click or key). */
export function startSound(sound) {
  if (sound.started) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  sound.ctx = ctx;
  sound.master = ctx.createGain();
  sound.master.gain.value = sound.on ? VOLUME_START : 0;
  sound.master.connect(ctx.destination);

  // The pad: two low sines a fifth apart, through a slow filter, breathing
  // almost imperceptibly — a hum to fall asleep to, not a melody.
  sound.padGain = ctx.createGain();
  sound.padGain.gain.value = 0.5;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.Q.value = 0.4;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 120;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();
  for (const freq of [110, 164.81, 220]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = freq === 220 ? 0.12 : 0.3;
    osc.connect(g);
    g.connect(filter);
    osc.start();
  }
  filter.connect(sound.padGain);
  sound.padGain.connect(sound.master);

  // The breath swell: a low sine that follows the breathing circle.
  sound.breathGain = ctx.createGain();
  sound.breathGain.gain.value = 0;
  const breathOsc = ctx.createOscillator();
  breathOsc.type = 'sine';
  breathOsc.frequency.value = 98;
  breathOsc.connect(sound.breathGain);
  sound.breathGain.connect(sound.master);
  breathOsc.start();

  sound.started = true;
}

/** Set the master volume for a settled-verse count (0..3) or the breath. */
export function setVolume(sound, settled, breathing) {
  if (!sound.started) return;
  const target = breathing ? VOLUME_BREATH : Math.max(0.02, VOLUME_START - settled * VOLUME_PER_VERSE);
  const now = sound.ctx.currentTime;
  sound.master.gain.cancelScheduledValues(now);
  sound.master.gain.setValueAtTime(sound.master.gain.value, now);
  sound.master.gain.linearRampToValueAtTime(sound.on ? target : 0, now + 2.5);
}

/** A soft bell: one quiet chime when a verse settles. */
export function chime(sound) {
  if (!sound.started || !sound.on) return;
  const ctx = sound.ctx;
  const now = ctx.currentTime;
  for (const [freq, gain] of [[880, 0.1], [1318.5, 0.05]]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
    osc.connect(g);
    g.connect(sound.master);
    osc.start(now);
    osc.stop(now + 3.6);
  }
}

/** Follow the breathing circle: swell in, fade out, over each breath. */
export function breathSwell(sound, phase) {
  if (!sound.started || !sound.breathGain) return;
  const now = sound.ctx.currentTime;
  sound.breathGain.gain.cancelScheduledValues(now);
  sound.breathGain.gain.setValueAtTime(sound.breathGain.gain.value, now);
  sound.breathGain.gain.linearRampToValueAtTime(0.12 * phase, now + 0.4);
}

/** Toggle sound on/off (the M key and the corner note). */
export function toggleSound(sound) {
  sound.on = !sound.on;
  if (sound.started) {
    const now = sound.ctx.currentTime;
    sound.master.gain.cancelScheduledValues(now);
    sound.master.gain.setValueAtTime(sound.master.gain.value, now);
    sound.master.gain.linearRampToValueAtTime(sound.on ? VOLUME_START : 0, now + 0.8);
  }
  return sound.on;
}
