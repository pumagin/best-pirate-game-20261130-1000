// audio.js — no sound files, no network: every boom and clink is a small
// WebAudio synthesis, started on the first user gesture (browsers insist).

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          this.ctx = new AC();
        } catch (e) { /* silent seas */ }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },
    boom() {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.28);
      gain.gain.setValueAtTime(0.5, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.35);
      // Noise burst for the crack.
      const len = ctx.sampleRate * 0.18;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.35, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      noise.connect(ng).connect(ctx.destination);
      noise.start(t);
    },
    clink() {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      for (const [f, d] of [[880, 0], [1320, 0.07]]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + d);
        gain.gain.setValueAtTime(0.16, t + d);
        gain.gain.exponentialRampToValueAtTime(0.001, t + d + 0.16);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t + d);
        osc.stop(t + d + 0.18);
      }
    },
    thud() {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(90, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.15);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    },
  };
  return audio;
}
