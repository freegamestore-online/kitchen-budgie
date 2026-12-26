/** Everything about the budgie that isn't drawing: needs, illness, bond, tricks and time. */

export const DAY = 600; // seconds in one of her days while you play
export const AWAY_DAY = 86400; // away from the game she lives in real time
const NIGHT = 0.83;
const MORNING = 0.27;

export type Need = "food" | "water" | "fun" | "clean" | "rest";
export const NEEDS: Need[] = ["food", "water", "fun", "clean", "rest"];

export type Colour = "green" | "blue" | "violet" | "yellow" | "snow";
export type TrickId = "step" | "turn" | "wave" | "bell" | "talk" | "dance";
export type IllKind = "cold" | "tummy" | "weak" | "fumes";

export interface Food {
  id: string;
  name: string;
  fill: number;
  joy: number;
  bad?: string;
  tint: string;
}
export const FOODS: Food[] = [
  { id: "pellets", name: "Pellets", fill: 60, joy: 2, tint: "#b98a4d" },
  { id: "seed", name: "Seed mix", fill: 50, joy: 6, tint: "#d9b45f" },
  { id: "broccoli", name: "Broccoli", fill: 34, joy: 7, tint: "#4f9a3f" },
  { id: "carrot", name: "Carrot", fill: 32, joy: 7, tint: "#ee8a34" },
  { id: "apple", name: "Apple", fill: 28, joy: 9, tint: "#dd4a3d" },
  { id: "millet", name: "Millet", fill: 16, joy: 18, tint: "#e3c069" },
  { id: "avocado", name: "Avocado", fill: 5, joy: 0, tint: "#6f8f3a", bad: "Avocado is poisonous to budgies." },
  { id: "chocolate", name: "Chocolate", fill: 5, joy: 0, tint: "#6b3f28", bad: "Chocolate is poisonous to budgies." },
];

export interface Trick {
  id: TrickId;
  name: string;
  cue: string;
  bond: number;
}
export const TRICKS: Trick[] = [
  { id: "step", name: "Step up", cue: "steps on the stick", bond: 1 },
  { id: "turn", name: "Turn around", cue: "turns around", bond: 1 },
  { id: "wave", name: "Wave", cue: "lifts her foot", bond: 2 },
  { id: "talk", name: "Talk", cue: "chatters", bond: 2 },
  { id: "bell", name: "Ring the bell", cue: "taps the bell", bond: 3 },
  { id: "dance", name: "Dance", cue: "bobs her head", bond: 4 },
];
export const TRICK_MAX = 5;

export interface Item {
  id: string;
  name: string;
  cost: number;
  wall?: boolean;
}
export const ITEMS: Item[] = [
  { id: "ladder", name: "Ladder", cost: 20 },
  { id: "mirror", name: "Mirror", cost: 25 },
  { id: "beads", name: "Bead toy", cost: 30 },
  { id: "swing", name: "Swing", cost: 45 },
  { id: "bunting", name: "Bunting", cost: 25 },
  { id: "sage", name: "Green", cost: 35, wall: true },
  { id: "sky", name: "Blue", cost: 35, wall: true },
  { id: "rose", name: "Pink", cost: 35, wall: true },
];

export const ILLS: Record<IllKind, { name: string; why: string }> = {
  cold: { name: "a cold", why: "A dirty cage or a cold draught can bring this on." },
  tummy: { name: "a bad tummy", why: "Old water or the wrong food can bring this on." },
  weak: { name: "weakness", why: "She has gone too long without what she needs." },
  fumes: { name: "sore lungs", why: "Smoke from a hot pan is very dangerous for birds." },
};

export interface Ill {
  kind: IllKind;
  doses: number;
  wait: number; // days until the next dose may be given
}

export interface Past {
  name: string;
  colour: Colour;
  days: number;
  tricks: number;
}

export interface Pet {
  v: 1;
  adopted: boolean;
  name: string;
  colour: Colour;
  age: number;
  clock: number;
  food: number;
  water: number;
  fun: number;
  clean: number;
  rest: number;
  health: number;
  ill: Ill | null;
  asleep: boolean;
  lights: boolean;
  alive: boolean;
  cause: string;
  coins: number;
  bond: number;
  tricks: Partial<Record<TrickId, number>>;
  owned: string[];
  wall: string;
  lastFood: string;
  same: number;
  word: string;
  seen: number;
  best: number;
  past: Past[];
}

export function fresh(old?: Pet): Pet {
  return {
    v: 1,
    adopted: false,
    name: "Kiwi",
    colour: "green",
    age: 0,
    clock: 0.36,
    food: 26,
    water: 20,
    fun: 60,
    clean: 75,
    rest: 95,
    health: 100,
    ill: null,
    asleep: false,
    lights: true,
    alive: true,
    cause: "",
    coins: old?.coins ?? 10,
    bond: 0,
    tricks: {},
    owned: old?.owned ?? [],
    wall: old?.wall ?? "cream",
    lastFood: "",
    same: 0,
    word: "hello",
    seen: Date.now(),
    best: old?.best ?? 0,
    past: old?.past ?? [],
  };
}

const clamp = (v: number) => Math.max(0, Math.min(100, v));
export const isNight = (p: Pet) => p.clock > NIGHT || p.clock < MORNING;
export const isYoung = (p: Pet) => p.age < 8;
export const bondLevel = (p: Pet) => Math.min(10, 1 + Math.floor((Math.sqrt(1 + p.bond / 5) - 1) * 1.25));
export const bondPart = (p: Pet) => {
  const l = bondLevel(p);
  if (l >= 10) return 100;
  const at = (n: number) => (((n - 1) / 1.25 + 1) ** 2 - 1) * 5;
  return ((p.bond - at(l)) / (at(l + 1) - at(l))) * 100;
};
export const learned = (p: Pet) => Object.values(p.tricks).filter((n) => (n ?? 0) > 0).length;

/** Points of health lost per day when a need is completely empty. */
const HARM: Record<Need, number> = { food: 22, water: 26, clean: 8, fun: 5, rest: 5 };
const DROP: Record<Need, number> = { food: 85, water: 95, fun: 125, clean: 38, rest: 130 };

export function catchIll(p: Pet, kind: IllKind) {
  if (!p.ill && p.alive) p.ill = { kind, doses: 0, wait: 0 };
}

/** Move her life on by `days`. `away` is when the game is closed: she puts herself to bed. */
export function live(p: Pet, days: number, away = false, rnd: () => number = Math.random) {
  if (!p.adopted || !p.alive) return;
  let left = days;
  while (left > 0 && p.alive) {
    const d = Math.min(left, 0.01);
    left -= d;
    p.age += d;
    p.clock = (p.clock + d) % 1;
    const night = isNight(p);
    if (away) {
      p.asleep = night;
      p.lights = !night;
    } else if (p.asleep && !night && p.rest > 60) {
      p.asleep = false;
      p.lights = true;
    } else if (!p.asleep && p.rest <= 4) p.asleep = true;
    const slow = p.asleep ? 0.45 : 1;
    const toys = 1 - 0.09 * p.owned.filter((o) => o === "ladder" || o === "mirror" || o === "beads" || o === "swing").length;
    p.food = clamp(p.food - DROP.food * d * slow);
    p.water = clamp(p.water - DROP.water * d * slow);
    p.clean = clamp(p.clean - DROP.clean * d * slow);
    p.fun = clamp(p.fun - DROP.fun * d * toys * (p.asleep ? 0.15 : 1));
    // Sleeping with the light on is poor sleep.
    p.rest = clamp(p.rest + (p.asleep ? (p.lights ? 150 : 260) : -DROP.rest) * d);

    let harm = 0;
    for (const n of NEEDS) harm += HARM[n] * Math.max(0, (30 - p[n]) / 30);
    if (p.ill) {
      p.ill.wait = Math.max(0, p.ill.wait - d);
      if (p.ill.doses === 0 || p.ill.wait <= 0) harm += 18;
    }
    if (harm > 0.5) p.health = clamp(p.health - harm * d);
    else p.health = clamp(p.health + 42 * d);

    if (!p.ill) {
      const r = rnd();
      if (p.health < 50) {
        if (r < 9 * d) catchIll(p, "weak");
      } else if (p.clean < 22) {
        if (r < 1.6 * d) catchIll(p, "cold");
      } else if (p.water < 12) {
        if (r < 1.4 * d) catchIll(p, "tummy");
      }
    }
    if (p.health <= 0) die(p);
  }
}

function die(p: Pet) {
  p.alive = false;
  p.asleep = true;
  p.cause = p.water < 12
    ? "She had no fresh water."
    : p.food < 12
      ? "She went without food for too long."
      : p.ill
        ? `She had ${ILLS[p.ill.kind].name} and it wasn't treated in time.`
        : "She was too weak to go on.";
  p.past = [{ name: p.name, colour: p.colour, days: Math.max(1, Math.floor(p.age) + 1), tricks: learned(p) }, ...p.past].slice(0, 5);
}

export function love(p: Pet, n: number) {
  p.bond += n;
}

export function feed(p: Pet, f: Food): string {
  if (f.bad) {
    p.health = clamp(Math.max(8, p.health - 30));
    if (p.ill) p.ill.doses = 0;
    else catchIll(p, "tummy");
    return `${f.bad} She needs medicine.`;
  }
  if (p.food > 92 && f.id !== "millet") return "She's full.";
  p.same = p.lastFood === f.id ? p.same + 1 : 0;
  p.lastFood = f.id;
  const bored = p.same >= 2;
  p.food = clamp(p.food + f.fill * (bored ? 0.7 : 1));
  p.fun = clamp(p.fun + (bored ? 0 : f.joy));
  p.clean = clamp(p.clean - 3);
  love(p, bored ? 0.5 : 2);
  p.coins += 1;
  return bored ? `${f.name} again? She'd like a change.` : f.id === "millet" ? "Millet! Her favourite treat." : "Crunch, crunch.";
}

export function pour(p: Pet, level: number) {
  const gain = p.water < 70;
  p.water = clamp(Math.min(1, level / 0.7) * 100);
  if (gain) {
    love(p, 2);
    p.coins += 1;
  }
}

export function scrub(p: Pet) {
  if (p.clean < 85) {
    love(p, 2);
    p.coins += 2;
  }
  p.clean = 100;
}

export function amuse(p: Pet, n: number, coins = 0) {
  p.fun = clamp(p.fun + n);
  p.coins += coins;
  love(p, n / 10);
}

export function dose(p: Pet): string {
  if (!p.ill) return "She isn't ill.";
  if (p.ill.wait > 0) return "It's too soon for more medicine.";
  p.ill.doses += 1;
  if (p.ill.doses >= 2) {
    p.ill = null;
    p.health = clamp(p.health + 25);
    love(p, 6);
    return `${p.name} is better!`;
  }
  p.ill.wait = 0.2;
  p.health = clamp(p.health + 12);
  return "Good. One more dose in a little while.";
}

/** Why she won't play or learn right now, or an empty string if she will. */
export function refuses(p: Pet, effort: boolean): string {
  if (p.asleep) return "Shh, she's asleep.";
  if (p.ill) return "She's too ill. Open Check-up.";
  if (p.food < 12) return "She's too hungry.";
  if (p.water < 12) return "She's too thirsty.";
  if (effort && p.rest < 14) return "She's too tired.";
  if (effort && p.fun < 8) return "She's too unhappy. Stroke her first.";
  return "";
}

export function lesson(p: Pet, id: TrickId, hits: number): number {
  const was = p.tricks[id] ?? 0;
  const now = Math.min(TRICK_MAX, was + (hits >= 4 ? 1 : hits >= 2 ? 0.5 : 0));
  p.tricks[id] = now;
  p.food = clamp(p.food - 3);
  p.rest = clamp(p.rest - 5);
  p.fun = clamp(p.fun + hits * 3);
  p.coins += hits;
  love(p, 1 + hits);
  return now;
}

export function willDo(p: Pet, id: TrickId, rnd: () => number = Math.random): boolean {
  const skill = p.tricks[id] ?? 0;
  return rnd() < 0.35 + skill * 0.13 + (p.fun > 50 ? 0.1 : 0);
}

export function buy(p: Pet, it: Item): boolean {
  if (p.owned.includes(it.id)) {
    if (it.wall) p.wall = p.wall === it.id ? "cream" : it.id;
    return true;
  }
  if (p.coins < it.cost) return false;
  p.coins -= it.cost;
  p.owned.push(it.id);
  if (it.wall) p.wall = it.id;
  return true;
}

const KEY = "kitchen-budgie-v1";

export function save(p: Pet) {
  p.seen = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Private windows can refuse storage; the game still works until it's closed.
  }
}

export function load(): Pet {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Pet | null;
    if (p?.v === 1) return { ...fresh(), ...p };
  } catch {
    // Fall through to a new budgie.
  }
  return fresh();
}

/** The most pressing thing to tell the player, if anything. */
export function plea(p: Pet): string {
  if (!p.alive) return "";
  if (p.ill && p.ill.wait <= 0) return `${p.name} is ill. She needs medicine.`;
  if (p.health < 30) return `${p.name} is very weak.`;
  if (p.water < 25) return "Her water needs changing.";
  if (p.food < 25) return `${p.name} is hungry.`;
  if (p.clean < 25) return "Her cage is dirty.";
  if (!p.asleep && isNight(p)) return "It's late. Turn the light off so she can sleep.";
  if (!p.asleep && p.rest < 18) return `${p.name} is tired.`;
  if (!p.asleep && p.fun < 25) return `${p.name} is bored.`;
  return "";
}
