// Lullock — sound that is only ever generated, never fetched.
// A soft low pad hums underneath the session and a single chime sounds
// when a ring settles. The master gain follows the dimming: as the scene
// darkens, the sound quiets with it. Everything is WebAudio oscillators;
// the app ships no audio files and makes no network request.

import { VOLUME_START, VOLUME_END } from './config.js';

// Frequencies of the pad: a low root and its soft fifth, detuned slightly
// so the hum breathes instead of sitting still.
const PAD_FREQUENCIES = [110.0, 164.81, 220.5];
const CHIME_NOTES = [659.25, 830.61, 987.77];

export class LullabyAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.padOscillators = [];
    this.enabled = true;
    this.started = false;
  }

  // Must be called from a user gesture: browsers block audio before one.
  start() {
    if (this.started) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.enabled ? VOLUME_START : 0;
      this.master.connect(this.context.destination);
      this.startPad();
      this.started = true;
    } catch (err) {
      // Silence is a valid lullaby: a session without audio still plays.
      this.context = null;
    }
  }

  startPad() {
    const ctx = this.context;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.16;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 640;
    filter.connect(padGain);
    padGain.connect(this.master);
    for (const freq of PAD_FREQUENCIES) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      // A slow swell, one oscillator drifting against the others.
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05 + Math.random() * 0.04;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.03;
      lfo.connect(lfoGain);
      lfoGain.connect(padGain.gain);
      osc.connect(filter);
      osc.start();
      lfo.start();
      this.padOscillators.push(osc, lfo);
    }
  }

  // The scene's progress is 0 at the first turn and 1 when every ring
  // rests: the volume glides down with it, never jumping.
  quietTo(progress) {
    if (!this.context || !this.master) return;
    const target = VOLUME_START + (VOLUME_END - VOLUME_START) * progress;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.enabled ? target : 0, now, 1.2);
  }

  // One soft chime when a ring settles home: three notes, fading slowly.
  chime() {
    if (!this.context || !this.master || !this.enabled) return;
    const now = this.context.currentTime;
    CHIME_NOTES.forEach((freq, i) => {
      const osc = this.context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = this.context.createGain();
      const start = now + i * 0.14;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.4);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(start);
      osc.stop(start + 2.6);
    });
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(
        enabled ? VOLUME_START : 0,
        this.context.currentTime,
        0.4,
      );
    }
  }
}
