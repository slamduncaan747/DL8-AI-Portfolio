/** A very small synth for the home page, so playing a melody needs no audio library. */
export class Pluck {
  readonly ctx: AudioContext;
  private out: GainNode;

  constructor() {
    this.ctx = new AudioContext();
    this.out = this.ctx.createGain();
    this.out.gain.value = 0.5;
    this.out.connect(this.ctx.destination);
    // a short echo for some room
    const delay = this.ctx.createDelay(1);
    delay.delayTime.value = 0.3;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.22;
    const soften = this.ctx.createBiquadFilter();
    soften.type = "lowpass";
    soften.frequency.value = 1800;
    this.out.connect(delay).connect(soften).connect(wet);
    wet.connect(delay);
    wet.connect(this.ctx.destination);
  }

  note(midi: number, at: number, seconds: number) {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    if (hz > 12000) return;
    // very high notes are piercing at full level
    const level = 0.42 * Math.min(1, 700 / hz + 0.12);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + 0.008);
    env.gain.exponentialRampToValueAtTime(level * 0.45, at + 0.14);
    env.gain.setValueAtTime(level * 0.45, at + Math.max(0.15, seconds));
    env.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.15, seconds) + 0.35);
    env.connect(this.out);
    for (const [type, ratio, gain] of [["triangle", 1, 1], ["sine", 2, 0.25]] as const) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.value = hz * ratio;
      g.gain.value = gain;
      osc.connect(g).connect(env);
      osc.start(at);
      osc.stop(at + seconds + 0.6);
    }
  }

  /** Fade out quickly and silence anything already scheduled. */
  stop() {
    const now = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, now, 0.03);
    setTimeout(() => void this.ctx.close().catch(() => {}), 250);
  }
}
