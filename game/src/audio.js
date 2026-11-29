// All sound is synthesised with WebAudio: no audio files are shipped.
// A tiny pentatonic pluck loops as the dusk theme; hits, blocks, jumps and
// the KO sting are short oscillator/noise bursts.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicTimer = null;
    this.muted = false;
    this.step = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  jab() { this.noise(0.07, 0.5, 2600); this.tone(190, 0.07, 'square', 0.16, 90); }
  kick() { this.noise(0.12, 0.65, 1500); this.tone(130, 0.12, 'square', 0.22, 55); }
  block() { this.tone(520, 0.06, 'triangle', 0.2, 420); }
  jump() { this.tone(280, 0.12, 'sine', 0.14, 520); }
  special() { this.tone(660, 0.28, 'sawtooth', 0.16, 180); this.noise(0.22, 0.3, 3200); }
  ko() {
    this.noise(0.5, 0.8, 900);
    this.tone(220, 0.5, 'sawtooth', 0.25, 40);
    this.tone(440, 0.4, 'triangle', 0.2, 110);
  }
  round() { this.tone(523, 0.14, 'triangle', 0.25); setTimeout(() => this.tone(784, 0.22, 'triangle', 0.25), 130); }
  win() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.24), i * 140));
  }

  // Pentatonic dusk loop: one soft pluck every 320 ms, cycling a phrase.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const phrase = [220, 261.6, 293.7, 329.6, 392, 329.6, 293.7, 261.6];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const f = phrase[this.step % phrase.length];
      this.tone(f, 0.5, 'sine', 0.07);
      if (this.step % 4 === 0) this.tone(f / 2, 0.7, 'sine', 0.05);
      this.step++;
    }, 320);
  }

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
