/** Kitchen flight: hold to climb, let go to glide, pick up millet and miss the pans and jars. */
import { type BirdArt, type Ctx, drawBird, POSE, rng } from "./art";
import { drawMillet } from "./kitchen";

interface Gate {
  x: number;
  gap: number; // middle of the opening
  half: number;
  seed: number;
}
interface Seed {
  x: number;
  y: number;
  taken: boolean;
}

const H = 400;
const BX = 86;
const SIZE = 0.36;

export class Flight {
  y = 190;
  vy = 0;
  x = 0;
  got = 0;
  over = false;
  flapped = false;
  private up = false;
  private beat = 0;
  private started = false;
  private gates: Gate[] = [];
  private seeds: Seed[] = [];
  private next = 420;
  private n = 0;
  private fall = 0;

  constructor(private rnd: () => number = Math.random) {}

  hold(on: boolean) {
    if (on) this.started = true;
    this.up = on;
  }

  get speed() {
    return Math.min(215, 135 + this.n * 3.2);
  }

  step(dt: number) {
    this.flapped = false;
    if (!this.started) {
      this.y = 190 + Math.sin(this.beat) * 6;
      this.beat += dt * 4;
      return;
    }
    if (this.over) {
      this.fall += dt;
      this.vy += 700 * dt;
      this.y = Math.min(H - 20, this.y + this.vy * dt);
      return;
    }
    this.x += this.speed * dt;
    this.vy += (this.up ? -760 : 560) * dt;
    this.vy = Math.max(-215, Math.min(235, this.vy));
    this.y += this.vy * dt;
    if (this.y < 26) {
      this.y = 26;
      this.vy = 0;
    }
    const was = this.beat;
    this.beat += dt * (this.up ? 26 : 9);
    if (this.up && Math.floor(was / 6.28) !== Math.floor(this.beat / 6.28)) this.flapped = true;
    while (this.next < this.x + 900) {
      const prev = this.gates[this.gates.length - 1]?.gap ?? 200;
      const gap = Math.max(112, Math.min(288, prev + (this.rnd() - 0.5) * 210));
      this.gates.push({ x: this.next, gap, half: Math.max(62, 84 - this.n * 1.1), seed: Math.floor(this.rnd() * 9999) });
      this.seeds.push({ x: this.next + 6, y: gap, taken: false });
      if (this.rnd() > 0.35) this.seeds.push({ x: this.next + 118, y: gap + (this.rnd() - 0.5) * 120, taken: false });
      this.next += 225;
      this.n += 1;
    }
    const px = this.x + BX;
    for (const s of this.seeds) {
      if (!s.taken && Math.hypot(s.x - px, s.y - this.y) < 33) {
        s.taken = true;
        this.got += 1;
      }
    }
    for (const q of this.gates) {
      if (Math.abs(q.x - px) < 34 && Math.abs(this.y - q.gap) > q.half - 13) this.crash();
    }
    if (this.y > H - 30) this.crash();
    this.gates = this.gates.filter((q) => q.x > this.x - 90);
    this.seeds = this.seeds.filter((s) => s.x > this.x - 60);
  }

  private crash() {
    this.over = true;
    this.vy = -160;
  }

  draw(g: Ctx, w: number, h: number, art: BirdArt, t: number) {
    const s = Math.min(h / H, w / 340);
    const W = w / s;
    const spare = h / s - H;
    g.save();
    g.scale(s, s);
    g.translate(0, spare * 0.4);
    g.lineCap = "round";
    g.fillStyle = "#e9dfcb";
    g.fillRect(0, -spare, W, H + spare);
    // Tiles slide by slowly, the furniture faster.
    const off = (this.x * 0.45) % 50;
    g.strokeStyle = "#d6c8ae";
    g.lineWidth = 2;
    for (let row = -Math.ceil(spare / 50) * 2; row < 15; row++) {
      g.beginPath();
      g.moveTo(0, row * 25);
      g.lineTo(W, row * 25);
      for (let x = -off + Math.abs(row % 2) * 25; x < W + 50; x += 50) {
        g.moveTo(x, row * 25);
        g.lineTo(x, row * 25 + 25);
      }
      g.stroke();
    }
    for (let i = Math.floor((this.x * 0.45) / 360) - 1; i < 6 + W / 360; i++) {
      const x = i * 360 + 200 - this.x * 0.45;
      if (x < -140 || x > W + 10) continue;
      g.fillStyle = "#fbf8f1";
      g.fillRect(x, 84, 128, 150);
      g.fillStyle = "#a9d5ec";
      g.fillRect(x + 8, 92, 52, 134);
      g.fillRect(x + 68, 92, 52, 134);
      g.fillStyle = "#8fbf82";
      g.fillRect(x + 8, 190, 52, 36);
      g.fillRect(x + 68, 182, 52, 44);
    }
    g.fillStyle = "#b98755";
    g.fillRect(0, H - 34, W, 34);
    g.fillStyle = "#d3a670";
    g.fillRect(0, H - 34, W, 6);
    if (spare > 4) this.cupboards(g, W, spare);

    for (const q of this.gates) this.gate(g, q, q.x - this.x);
    for (const m of this.seeds) if (!m.taken) drawMillet(g, m.x - this.x, m.y + Math.sin(t * 3 + m.x) * 3, 1.05, -0.25);

    g.save();
    g.translate(BX, this.y);
    g.scale(SIZE, SIZE);
    const tilt = this.over ? 0.9 + this.fall * 3 : 0.95 + Math.max(-0.35, Math.min(0.4, this.vy / 500));
    drawBird(g, art, { ...POSE, y: 62, lean: tilt, head: -tilt * 0.72, open: 1, flap: this.over ? 0.8 : Math.sin(this.beat), beak: this.over ? 0.8 : 0, eye: this.over ? 0.3 : 1 });
    g.restore();
    if (!this.started) {
      g.fillStyle = "rgba(38,30,24,.82)";
      g.beginPath();
      g.roundRect(W / 2 - 118, 292, 236, 40, 20);
      g.fill();
      g.fillStyle = "#fffaf0";
      g.font = "700 17px Manrope, sans-serif";
      g.textAlign = "center";
      g.fillText("Hold to climb, let go to glide", W / 2, 318);
      g.textAlign = "start";
    }
    g.restore();
  }

  /** Below the worktop on tall screens. */
  private cupboards(g: Ctx, W: number, spare: number) {
    g.fillStyle = "#3f7b7d";
    g.fillRect(0, H, W, spare);
    g.fillStyle = "rgba(0,0,0,.25)";
    g.fillRect(0, H, W, 7);
    const off = this.x % 130;
    for (let x = -off; x < W; x += 130) {
      g.strokeStyle = "rgba(10,40,42,.4)";
      g.lineWidth = 2;
      g.strokeRect(x + 8, H + 18, 114, spare);
      g.strokeStyle = "#d8b06a";
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x + 48, H + 32);
      g.lineTo(x + 82, H + 32);
      g.stroke();
    }
  }

  private gate(g: Ctx, q: Gate, x: number) {
    const r = rng(q.seed);
    const top = q.gap - q.half;
    const low = q.gap + q.half;
    // A pan on a long hook from above.
    g.strokeStyle = "#7d8186";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(x, -400);
    g.lineTo(x, Math.max(0, top - 50));
    g.stroke();
    const pan = ["#b5562f", "#44474d", "#3f7f8c"][Math.floor(r() * 3)]!;
    g.fillStyle = pan;
    g.beginPath();
    g.arc(x, top - 27, 27, 0, 7);
    g.fill();
    g.fillStyle = "rgba(0,0,0,.25)";
    g.beginPath();
    g.arc(x, top - 27, 20, 0, 7);
    g.fill();
    g.strokeStyle = "rgba(255,255,255,.45)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, top - 27, 23.5, 3.5, 4.8);
    g.stroke();
    // Jars and tins stacked from below.
    let y = H - 32;
    while (y > low + 4) {
      const h = Math.min(y - low, 44 + r() * 20);
      const c = ["#c8553d", "#e0a44e", "#5c8d62", "#4b78a8", "#8a5a83"][Math.floor(r() * 5)]!;
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(x - 25, y - h, 50, h, 5);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.75)";
      if (h > 26) g.fillRect(x - 25, y - h * 0.68, 50, h * 0.36);
      g.fillStyle = "rgba(255,255,255,.3)";
      g.fillRect(x - 20, y - h + 3, 5, h - 6);
      g.fillStyle = "rgba(0,0,0,.18)";
      g.fillRect(x + 14, y - h + 2, 11, h - 4);
      y -= h;
    }
  }
}
