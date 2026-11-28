// All sound is synthesised with the Web Audio API: no audio files, no network.
// A gobble, a jump whoosh, a corn blip, a hit thud, a dash swish, a win jingle
// and a caught sting. Sound starts only after the first user gesture, as browsers
// require; before that the calls are silent no-ops.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** Unlock audio from a user gesture (call from the confirm handler). */
  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  function noise(dur, vol, lowpass) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const now = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  /** The turkey's gobble: three quick low clucks. */
  function gobble() {
    tone(320, 0.09, 'square', 0.12, 180);
    setTimeout(() => tone(380, 0.09, 'square', 0.12, 200), 90);
    setTimeout(() => tone(300, 0.14, 'square', 0.14, 150), 180);
  }

  function jump() {
    noise(0.16, 0.1, 900);
    tone(300, 0.16, 'sine', 0.08, 620);
  }

  function dash() {
    noise(0.22, 0.16, 2400);
  }

  function corn() {
    tone(880, 0.07, 'sine', 0.12, 1320);
  }

  function goldenCorn() {
    tone(880, 0.08, 'sine', 0.12, 1320);
    setTimeout(() => tone(1174, 0.1, 'sine', 0.12, 1760), 70);
  }

  function hit() {
    noise(0.25, 0.25, 500);
    tone(140, 0.25, 'sawtooth', 0.16, 60);
  }

  function upgrade() {
    tone(523, 0.09, 'triangle', 0.12);
    setTimeout(() => tone(659, 0.09, 'triangle', 0.12), 90);
    setTimeout(() => tone(784, 0.14, 'triangle', 0.12), 180);
  }

  function farmerClose() {
    tone(196, 0.3, 'sawtooth', 0.1, 98);
  }

  function win() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.22, 'triangle', 0.14), i * 130));
  }

  function caught() {
    const notes = [392, 330, 262, 196];
    notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.3, 'sawtooth', 0.12), i * 160));
  }

  return {
    unlock, gobble, jump, dash, corn, goldenCorn, hit, upgrade, farmerClose, win, caught,
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
