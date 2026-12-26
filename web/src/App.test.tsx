import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

let frame: FrameRequestCallback = () => {};
let now = 0;
let root: Root;
let box: HTMLElement;

/** Enough of a canvas for the drawing code to run without a browser. */
const pen: unknown = new Proxy({} as Record<string, unknown>, {
  get: (t, k: string) =>
    t[k] ??
    (k === "getImageData" || k === "createImageData"
      ? (...a: number[]) => ({ data: new Uint8ClampedArray(a.at(-1)! * a.at(-2)! * 4) })
      : k === "measureText"
        ? () => ({ width: 40 })
        : /^create/.test(k)
          ? () => ({ addColorStop() {}, setTransform() {} })
          : () => undefined),
  set: (t, k: string, v) => {
    t[k] = v;
    return true;
  },
});

const run = (seconds: number) =>
  act(async () => {
    for (let i = 0; i < seconds * 20; i++) frame((now += 50));
  });
const button = (name: string) => {
  const all = [...box.querySelectorAll("button")];
  const hit = all.find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").startsWith(name));
  if (!hit) throw new Error(`No button ${name}: ${all.map((b) => b.getAttribute("aria-label") ?? b.textContent).join(" | ")}`);
  return hit;
};
const press = (name: string) => act(async () => button(name).click());
const pet = () => JSON.parse(localStorage.getItem("kitchen-budgie-v1")!);

const show = async () => {
  const { default: App } = await import("./App");
  box = document.createElement("div");
  document.body.append(box);
  root = createRoot(box);
  await act(async () => root.render(<App />));
};

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => {
    frame = f;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("Path2D", class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} closePath() {} ellipse() {} arc() {} addPath() {} rect() {} roundRect() {} });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pen as never);
});

afterEach(async () => {
  await act(async () => root.unmount());
  box.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("brings her home, feeds her and starts a lesson", async () => {
  await show();
  await press("Blue");
  await press("Bring her home");
  await run(1);
  await press("Food");
  await press("Carrot");
  await run(4);
  expect(pet()).toMatchObject({ adopted: true, colour: "blue", lastFood: "carrot", coins: 11 });
  await press("Train");
  await press("Teach");
  expect(box.textContent).toContain("steps on the stick");
  await press("Stop");
  await press("Play");
  await press("Cups");
  await run(8);
  await press("Left");
  await run(1);
  expect(box.textContent).toMatch(/Cups|found/);
});

it("says goodbye after she was forgotten, then starts again", async () => {
  const { fresh } = await import("./game/sim");
  localStorage.setItem("kitchen-budgie-v1", JSON.stringify({ ...fresh(), adopted: true, name: "Pip", seen: Date.now() - 9 * 864e5 }));
  await show();
  expect(box.textContent).toContain("Pip has died");
  await press("Look after another budgie");
  expect(button("Bring her home")).toBeTruthy();
});
