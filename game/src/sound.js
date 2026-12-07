// The Clockmaker's Fox — every sound is synthesised in the browser with WebAudio:
// a soft tick, a click, a music-box arpeggio, a purr, a ratchet wind and the
// midnight bells. No audio files, no network. The context is made on the first
// gesture (a browser will not let it start sooner), and M silences it.

const TUNE_NOTES = [880, 1046.5, 1318.5, 1046.5, 1174.7, 1568, 1318.5, 1046.5];

export function createSound() {
  let context = null;
  let muted = false;
  let tickTimer = 0;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, at, dur, type, gain) {
    const audio = ensure();
    if (audio === null || muted) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, audio.currentTime + at);
    amp.gain.linearRampToValueAtTime(gain, audio.currentTime + at + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + at + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start(audio.currentTime + at);
    osc.stop(audio.currentTime + at + dur + 0.05);
  }

  return {
    /** Call from any gesture so the browser unlocks audio. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    click() {
      tone(660, 0, 0.07, 'triangle', 0.08);
    },
    take() {
      tone(523.25, 0, 0.09, 'triangle', 0.1);
      tone(783.99, 0.07, 0.12, 'triangle', 0.1);
    },
    tick() {
      tone(1200, 0, 0.03, 'square', 0.02);
    },
    oil() {
      tone(392, 0, 0.25, 'sine', 0.08);
      tone(329.63, 0.12, 0.3, 'sine', 0.07);
    },
    refuse() {
      tone(220, 0, 0.12, 'sawtooth', 0.05);
      tone(196, 0.12, 0.16, 'sawtooth', 0.05);
    },
    pet() {
      const audio = ensure();
      if (audio === null || muted) return;
      const osc = audio.createOscillator();
      const amp = audio.createGain();
      const lfo = audio.createOscillator();
      const lfoAmp = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = 55;
      lfo.type = 'sine';
      lfo.frequency.value = 24;
      lfoAmp.gain.value = 18;
      lfo.connect(lfoAmp).connect(osc.frequency);
      amp.gain.setValueAtTime(0.0001, audio.currentTime);
      amp.gain.linearRampToValueAtTime(0.12, audio.currentTime + 0.1);
      amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.9);
      osc.connect(amp).connect(audio.destination);
      osc.start();
      lfo.start();
      osc.stop(audio.currentTime + 0.95);
      lfo.stop(audio.currentTime + 0.95);
    },
    tune() {
      for (let index = 0; index < TUNE_NOTES.length; index += 1) {
        tone(TUNE_NOTES[index], index * 0.16, 0.5, 'sine', 0.07);
      }
    },
    wind() {
      for (let index = 0; index < 6; index += 1) tone(1800, index * 0.09, 0.04, 'square', 0.05);
      tone(1046.5, 0.6, 0.4, 'triangle', 0.09);
    },
    bells() {
      for (let strike = 0; strike < 3; strike += 1) {
        tone(523.25, strike * 0.9, 1.4, 'sine', 0.14);
        tone(784.0, strike * 0.9, 1.1, 'sine', 0.07);
        tone(261.6, strike * 0.9, 1.6, 'sine', 0.1);
      }
    },
    /** The soft clock tick, once a second while play runs; the caller paces it. */
    secondTick(now) {
      if (now - tickTimer >= 1000) {
        tickTimer = now;
        this.tick();
      }
    },
  };
}
