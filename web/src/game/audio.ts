/** Every sound is made here, so there are no files to load. */
export class Audio {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private muted = true;
  private noise: AudioBuffer | null = null;

  setMuted(m: boolean) {
    this.muted = m;
    if (!m) this.wake();
  }

  wake() {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.out = this.ctx.createGain();
        this.out.gain.value = 0.5;
        this.out.connect(this.ctx.destination);
        const b = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.noise = b;
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  private tone(from: number, to: number, at: number, len: number, vol: number, type: OscillatorType = "sine", trill = 0) {
    const c = this.ctx;
    if (this.muted || !c || !this.out) return;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    if (trill) {
      const l = c.createOscillator();
      const lg = c.createGain();
      l.frequency.value = trill;
      lg.gain.value = from * 0.12;
      l.connect(lg).connect(o.frequency);
      l.start(t);
      l.stop(t + len);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, len / 3));
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + len + 0.02);
  }

  private hiss(freq: number, at: number, len: number, vol: number, q = 1) {
    const c = this.ctx;
    if (this.muted || !c || !this.out || !this.noise) return;
    const t = c.currentTime + at;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + len + 0.02);
  }

  chirp() {
    const f = 2700 + Math.random() * 900;
    this.tone(f, f * 1.35, 0, 0.07, 0.16);
    this.tone(f * 1.3, f * 0.9, 0.08, 0.09, 0.14);
  }

  /** Budgies ramble: a run of short trills, chips and slides. */
  warble(n = 9) {
    let t = 0;
    for (let i = 0; i < n; i++) {
      const f = 1900 + Math.random() * 2100;
      const len = 0.05 + Math.random() * 0.12;
      this.tone(f, f * (0.75 + Math.random() * 0.6), t, len, 0.12, "sine", Math.random() > 0.5 ? 38 : 0);
      t += len + Math.random() * 0.06;
    }
  }

  talk(word: string) {
    [...word].forEach((c, i) => {
      if (c === " ") return;
      const f = 900 + ((c.charCodeAt(0) * 37) % 700);
      this.tone(f, f * 1.12, i * 0.085, 0.08, 0.13, "triangle", 60);
      this.tone(f * 2.4, f * 2.2, i * 0.085, 0.06, 0.05);
    });
  }

  squawk() {
    this.tone(1500, 900, 0, 0.16, 0.14, "sawtooth", 70);
    this.tone(1650, 950, 0.2, 0.14, 0.12, "sawtooth", 70);
  }

  sad() {
    this.tone(1700, 1100, 0, 0.35, 0.1);
  }

  crunch() {
    this.hiss(3200, 0, 0.045, 0.35, 2);
    this.hiss(2300, 0.06, 0.04, 0.25, 2);
  }

  sip() {
    this.tone(700, 1200, 0, 0.05, 0.08);
  }

  pour() {
    this.hiss(1300, 0, 0.14, 0.18, 0.8);
  }

  splash() {
    this.hiss(1800, 0, 0.35, 0.35, 0.6);
  }

  wipe() {
    this.hiss(4200, 0, 0.09, 0.12, 1.4);
  }

  flap() {
    this.hiss(500, 0, 0.09, 0.28, 0.8);
  }

  bell() {
    for (const [f, v] of [[2093, 0.16], [4186, 0.06], [5650, 0.04]] as const) this.tone(f, f * 0.998, 0, 0.9, v);
  }

  click() {
    this.hiss(5200, 0, 0.018, 0.6, 3);
    this.hiss(3000, 0.09, 0.018, 0.4, 3);
  }

  good() {
    [784, 988, 1319].forEach((f, i) => this.tone(f, f, i * 0.09, 0.22, 0.12, "triangle"));
  }

  bad() {
    this.tone(300, 210, 0, 0.25, 0.14, "triangle");
  }

  tap() {
    this.tone(620, 820, 0, 0.05, 0.08, "triangle");
  }

  sizzle() {
    this.hiss(5600, 0, 0.5, 0.08, 0.7);
  }

  farewell() {
    [659, 587, 494, 392].forEach((f, i) => this.tone(f, f, i * 0.42, 0.9, 0.12, "triangle"));
  }
}
