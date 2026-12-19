// Synthesised cockpit audio: engine, slipstream, chimes and warnings. No files.
export class CockpitAudio {
  constructor() { this.ctx = null; this.muted = false; this.volume = 0.7; this.engine = null; this.wind = null; }
  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    const ctx = this.ctx = new AudioContext();
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : this.volume * 0.5;
    this.master.connect(ctx.destination);
    // Engine: two detuned saws through a low-pass, pitch follows throttle.
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    this.oscA = ctx.createOscillator(); this.oscA.type = 'sawtooth'; this.oscA.frequency.value = 62;
    this.oscB = ctx.createOscillator(); this.oscB.type = 'square'; this.oscB.frequency.value = 31;
    this.oscA.connect(lp); this.oscB.connect(lp); lp.connect(this.engineGain); this.engineGain.connect(this.master);
    this.oscA.start(); this.oscB.start();
    // Wind: looped noise buffer, band-passed, gain follows airspeed.
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
    src.connect(bp); bp.connect(this.windGain); this.windGain.connect(this.master); src.start();
  }
  setFlight(throttle, speedKmh, flying) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.oscA.frequency.setTargetAtTime(52 + throttle * 88, t, 0.12);
    this.oscB.frequency.setTargetAtTime(26 + throttle * 44, t, 0.12);
    this.engineGain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.11 : 0, t, 0.2);
    this.windGain.gain.setTargetAtTime(flying ? Math.min(0.14, speedKmh / 1800) : 0, t, 0.3);
  }
  tone(freq, dur = 0.18, type = 'sine', gain = 0.16, slide = 0) {
    if (!this.ctx) return; const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  chime() { this.tone(880, 0.22, 'sine', 0.14); setTimeout(() => this.tone(1318, 0.3, 'sine', 0.12), 90); }
  thump() { this.tone(120, 0.28, 'sine', 0.3, -70); }
  shutter() { this.tone(2400, 0.05, 'square', 0.06); setTimeout(() => this.tone(1600, 0.06, 'square', 0.05), 60); }
  warn() { this.tone(196, 0.22, 'triangle', 0.16); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.42, 'triangle', 0.15), i * 130)); }
  click() { this.tone(660, 0.06, 'sine', 0.07); }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : this.volume * 0.5; return this.muted; }
  setVolume(v) { this.volume = v; if (this.master && !this.muted) this.master.gain.value = v * 0.5; }
}
