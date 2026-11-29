export class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this._volume = 0.7;
    this.muted = false;
    this._wakaPhase = false;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this._volume;
    this.masterGain.connect(this.ctx.destination);
  }

  _resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(v) {
    this._volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && !this.muted) {
      this.masterGain.gain.value = this._volume;
    }
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this._volume;
    }
  }

  toggle() {
    this.setMuted(!this.muted);
    return !this.muted;
  }

  _osc(type, freqStart, freqEnd, duration, gainStart = 0.08, gainEnd = 0.01) {
    if (!this.ctx || (this.muted || this._volume === 0)) return;
    this._resume();
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
      }
      gain.gain.setValueAtTime(gainStart, now);
      gain.gain.linearRampToValueAtTime(gainEnd, now + duration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration);
    } catch {}
  }

  playWaka() {
    if (!this.ctx || this.muted || this._volume === 0) return;
    this._resume();
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      osc.type = 'triangle';
      const f1 = this._wakaPhase ? 320 : 420;
      const f2 = this._wakaPhase ? 240 : 320;
      this._wakaPhase = !this._wakaPhase;
      osc.frequency.setValueAtTime(f1, now);
      osc.frequency.exponentialRampToValueAtTime(f2, now + 0.1);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {}
  }

  playEatGhost() {
    this._osc('square', 400, 900, 0.3, 0.12, 0.01);
  }

  playDeath() {
    this._osc('sawtooth', 600, 80, 0.85, 0.15, 0.01);
  }

  playFruit() {
    if (!this.ctx || this.muted || this._volume === 0) return;
    this._resume();
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, i) => {
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.07);
        gain.gain.setValueAtTime(0.1, now + i * 0.07);
        gain.gain.linearRampToValueAtTime(0.01, now + (i + 1) * 0.07);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + i * 0.07);
        osc.stop(now + (i + 1) * 0.07);
      } catch {}
    });
  }

  playExtraLife() {
    if (!this.ctx || this.muted || this._volume === 0) return;
    this._resume();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    let t = this.ctx.currentTime;
    notes.forEach((f) => {
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.linearRampToValueAtTime(0.01, t + 0.09);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.09);
        t += 0.08;
      } catch {}
    });
  }

  playIntro() {
    if (!this.ctx || this.muted || this._volume === 0) return;
    this._resume();
    const notes = [
      { f: 493.88, d: 0.1 }, { f: 987.77, d: 0.1 }, { f: 739.99, d: 0.1 },
      { f: 622.25, d: 0.1 }, { f: 987.77, d: 0.1 }, { f: 739.99, d: 0.1 },
      { f: 622.25, d: 0.2 },
    ];
    let t = this.ctx.currentTime;
    notes.forEach((n) => {
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(n.f, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.linearRampToValueAtTime(0.01, t + n.d);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + n.d);
        t += n.d;
      } catch {}
    });
  }

  playStageClear() {
    if (!this.ctx || this.muted || this._volume === 0) return;
    this._resume();
    const notes = [659.25, 783.99, 880, 1046.5, 880, 1046.5];
    let t = this.ctx.currentTime;
    notes.forEach((f) => {
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.linearRampToValueAtTime(0.01, t + 0.12);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.12);
        t += 0.1;
      } catch {}
    });
  }
}
