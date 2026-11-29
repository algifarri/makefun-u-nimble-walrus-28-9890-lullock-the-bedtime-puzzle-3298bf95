// Sound, synthesized live, no audio files: a low two-note hum that starts the moment the
// player first touches the game (browsers ask for a gesture before sound), a soft chime each
// time a mote settles, and a breath swell under the closing cue. The hum's volume follows the
// dimming, so the night quiets exactly as it darkens — never a sudden drop, never silence
// before the end.

import { QUIET_PER_MOTE } from './config.js';

export function createAudio() {
  let context = null;
  let humGain = null;
  let breathGain = null;
  let started = false;

  /** Build the audio graph on the player's first gesture; browsers need one before sound. */
  function ensureStarted() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      const master = context.createGain();
      master.gain.value = 1;
      master.connect(context.destination);

      // The hum: two low sines a fifth apart, through a low-pass filter, barely there.
      humGain = context.createGain();
      humGain.gain.value = 0.05;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      humGain.connect(filter);
      filter.connect(master);
      for (const frequency of [110, 164.81]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        osc.connect(humGain);
        osc.start();
      }

      // The breath swell: a single soft sine the breathing cue raises and lowers.
      breathGain = context.createGain();
      breathGain.gain.value = 0;
      const breathOsc = context.createOscillator();
      breathOsc.type = 'sine';
      breathOsc.frequency.value = 220;
      breathOsc.connect(breathGain);
      breathGain.connect(master);
      breathOsc.start();

      started = true;
    } catch {
      // No audio is a quiet night, not a broken one: the game plays on in silence.
      context = null;
    }
  }

  /** The hum quiets with the dimming: one mote home, one small step down in volume. */
  function setQuietness(settledCount) {
    if (!context || !humGain) return;
    const target = 0.05 * (1 - QUIET_PER_MOTE * settledCount);
    humGain.gain.setTargetAtTime(Math.max(0.012, target), context.currentTime, 1.5);
  }

  /** One settling chime: a soft bell, its note climbing the ladder as motes come home. */
  function chime(frequency) {
    if (!context) return;
    const now = context.currentTime;
    for (const [partial, level] of [[1, 0.16], [2, 0.05]]) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency * partial;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start(now);
      osc.stop(now + 3);
    }
  }

  /** The breath swell follows the breathing circle: in with the in-breath, out with the out. */
  function setBreath(scale, phase) {
    if (!context || !breathGain) return;
    const target = phase === 'in' ? 0.015 + 0.02 * scale : 0.008;
    breathGain.gain.setTargetAtTime(target, context.currentTime, 1.2);
  }

  function hush() {
    if (!context || !breathGain) return;
    breathGain.gain.setTargetAtTime(0, context.currentTime, 1.5);
  }

  return { ensureStarted, setQuietness, chime, setBreath, hush };
}
