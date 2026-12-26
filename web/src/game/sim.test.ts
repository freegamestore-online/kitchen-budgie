import { expect, it } from "vitest";
import * as S from "./sim";

const never = () => 1; // no chance illness
const adopted = (over: Partial<S.Pet> = {}): S.Pet => ({ ...S.fresh(), adopted: true, food: 100, water: 100, fun: 100, clean: 100, rest: 100, ...over });

/** Days until she dies if nobody looks after her. */
const lasts = (away: boolean) => {
  const p = adopted();
  let d = 0;
  while (p.alive && d < 20) {
    S.live(p, 0.02, away, never);
    d += 0.02;
  }
  return d;
};

it("survives a missed day but not being forgotten", () => {
  const p = adopted();
  S.live(p, 1, true, never);
  expect(p.alive).toBe(true);
  expect(p.health).toBeGreaterThan(60);
  expect(lasts(true)).toBeGreaterThan(2);
  expect(lasts(true)).toBeLessThan(5);
  expect(lasts(false)).toBeLessThan(5);
});

it("lives happily for weeks with good care", () => {
  const p = adopted();
  for (let i = 0; i < 90; i++) {
    S.live(p, 1 / 3, true, never);
    S.feed(p, S.FOODS[i % 5]!);
    S.pour(p, 0.8);
    S.scrub(p);
    S.amuse(p, 60);
  }
  expect(p.alive).toBe(true);
  expect(p.health).toBeGreaterThan(95);
  expect(S.bondLevel(p)).toBeGreaterThan(5);
});

it("gets ill from poison and better with two doses", () => {
  const p = adopted();
  S.feed(p, S.FOODS.find((f) => f.id === "avocado")!);
  expect(p.ill?.kind).toBe("tummy");
  expect(S.refuses(p, true)).toContain("ill");
  S.dose(p);
  expect(S.dose(p)).toContain("too soon");
  S.live(p, 0.25, false, never);
  expect(S.dose(p)).toContain("better");
  expect(p.ill).toBeNull();
});

it("can die of an illness nobody treats, and is remembered", () => {
  const p = adopted();
  S.catchIll(p, "cold");
  p.health = 1;
  S.live(p, 0.2, false, never);
  expect(p.alive).toBe(false);
  expect(p.cause).toContain("a cold");
  const next = S.fresh(p);
  expect(next.past[0]!.name).toBe("Kiwi");
  expect(next.alive).toBe(true);
});

it("learns with good timing and only then performs well", () => {
  const p = adopted();
  expect(S.lesson(p, "wave", 1)).toBe(0);
  expect(S.lesson(p, "wave", 5)).toBe(1);
  for (let i = 0; i < 9; i++) S.lesson(p, "wave", 5);
  expect(p.tricks.wave).toBe(5);
  expect(S.willDo(p, "wave", () => 0.95)).toBe(true);
});

it("keeps coins and toys for the next budgie", () => {
  const p = adopted({ coins: 50 });
  expect(S.buy(p, S.ITEMS[0]!)).toBe(true);
  expect(S.buy(p, S.ITEMS[3]!)).toBe(false);
  expect(S.fresh(p).owned).toEqual(["ladder"]);
  expect(S.fresh(p).coins).toBe(30);
});
