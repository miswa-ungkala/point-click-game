// Sound: tiny synthesized blips and chimes from the Web Audio API —
// original sounds, no audio files, no network. Silent until the first
// click unlocks the AudioContext (browsers demand a gesture), and silent
// in headless runs where there is no AudioContext at all.
export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, when, dur, gain = 0.08, type = 'sine') {
    if (!this.ctx || !this.enabled) return;
    try {
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(0, this.ctx.currentTime + when);
      amp.gain.linearRampToValueAtTime(gain, this.ctx.currentTime + when + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + when + dur);
      osc.connect(amp);
      amp.connect(this.ctx.destination);
      osc.start(this.ctx.currentTime + when);
      osc.stop(this.ctx.currentTime + when + dur + 0.05);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  blip() {
    this.tone(660, 0, 0.09, 0.05, 'triangle');
  }

  pickup() {
    this.tone(520, 0, 0.1, 0.06, 'triangle');
    this.tone(780, 0.07, 0.12, 0.06, 'triangle');
  }

  chime() {
    // The midnight bell: C–E–G–C, each note ringing over the last.
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, i * 0.16, 0.9, 0.07));
  }

  tick() {
    this.tone(880, 0, 0.05, 0.03, 'square');
  }
}
