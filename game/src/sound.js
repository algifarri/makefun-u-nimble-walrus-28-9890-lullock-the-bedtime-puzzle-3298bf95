// The sound: nothing but soft WebAudio tones, made on the spot, no audio files. A low
// two-note pad hums underneath the whole session and fades with the light; turning a piece
// ticks quietly, settling one rings a soft chime, and each breath of the closing cue swells
// gently. Nothing starts until the player first touches the game (browsers require a gesture).

export function createSound() {
  let context = null;
  let master = null;
  let padGain = null;
  let level = 1;
  let started = false;

  /** Build the audio graph on the player's first gesture; silent until then. */
  function ensure() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      // The pad: two low sine tones a fifth apart, through a soft low-pass, swelling slowly.
      padGain = context.createGain();
      padGain.gain.value = 0.5;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      for (const frequency of [174.61, 261.63]) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        voice.connect(padGain);
        voice.start();
      }
      padGain.connect(filter);
      filter.connect(master);
      const swell = context.createOscillator();
      swell.frequency.value = 0.08;
      const swellGain = context.createGain();
      swellGain.gain.value = 0.12;
      swell.connect(swellGain);
      swellGain.connect(padGain.gain);
      swell.start();
      started = true;
      applyLevel();
    } catch {
      // No audio on this browser: the game stays silent and keeps playing.
      context = null;
    }
  }

  function applyLevel() {
    if (!context || !master) return;
    const target = 0.14 * level;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.linearRampToValueAtTime(target, context.currentTime + 1.2);
  }

  /** The room's loudness follows the dimming: 1 at the start, near-silent at the end. */
  function setLevel(next) {
    level = Math.min(1, Math.max(0, next));
    applyLevel();
  }

  function tone(frequency, seconds, peak, type) {
    if (!context || !master) return;
    try {
      const voice = context.createOscillator();
      voice.type = type ?? 'sine';
      voice.frequency.value = frequency;
      const gain = context.createGain();
      const now = context.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(peak * level, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      voice.connect(gain);
      gain.connect(master);
      voice.start(now);
      voice.stop(now + seconds + 0.1);
    } catch {
      // A tone that fails to play is a quiet night, not an error.
    }
  }

  /** The soft tick of a piece turning. */
  function tick() {
    tone(392, 0.25, 0.1, 'sine');
  }

  /** The chime when a piece settles home. */
  function chime() {
    tone(523.25, 1.6, 0.22, 'sine');
    tone(783.99, 1.2, 0.08, 'sine');
  }

  /** The gentle swell that opens each breath of the closing cue. */
  function breathSwell() {
    tone(196, 2.2, 0.12, 'sine');
  }

  return { ensure, setLevel, tick, chime, breathSwell };
}
