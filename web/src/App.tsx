import { GameConfirm, GameShell, GameTopbar, useSound } from "@freegamestore/games";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PLUMAGE } from "./game/art";
import * as S from "./game/sim";
import { type Snap, Stage } from "./game/stage";
import { Bar, Btn, Icon, type IconName } from "./ui/bits";
import { CheckSheet, FoodSheet, PlaySheet, ShopSheet, TrainSheet } from "./ui/sheets";

type Open = "food" | "play" | "train" | "check" | "shop" | null;
const SHEETS = { food: FoodSheet, play: PlaySheet, train: TrainSheet, check: CheckSheet, shop: ShopSheet };

const Rules = () => (
  <div className="grid gap-3 text-[16px] leading-snug">
    <p>She lives in your kitchen and she needs you every day.</p>
    <p><b>Food and water:</b> feed her different foods and change her water. Hold to fill the dish and let go in the green band.</p>
    <p><b>Clean:</b> rub the mess off her tray.</p>
    <p><b>Play:</b> roll a ball, fly for millet, find the treat, or just stroke her.</p>
    <p><b>Train:</b> press Click at the exact moment she does the trick.</p>
    <p><b>Kitchen dangers:</b> tap a smoking pan or an open window straight away.</p>
    <p><b>If she's ill:</b> open Check-up and give her medicine. Without care she can die.</p>
    <p>One of her days takes ten minutes while you play. When the game is closed she lives in real time, so look in every day.</p>
    <p>More free games at <a className="font-bold text-accent underline" href="https://freegamestore.online">freegamestore.online</a>.</p>
  </div>
);

export default function App() {
  const [stage] = useState(() => new Stage());
  const s = useSyncExternalStore(stage.subscribe, stage.read);
  const [ask, setAsk] = useState(false);
  const p = s.pet;
  return (
    <GameShell
      topbar={
        <GameTopbar
          title="Kitchen Budgie"
          stats={[{ label: "Coins", value: p.coins, accent: true }, { label: "Day", value: p.adopted ? Math.floor(p.age) + 1 : 1 }]}
          rules={<Rules />}
          onRestart={() => (p.adopted && p.alive ? setAsk(true) : stage.another())}
        />
      }
    >
      <Kitchen stage={stage} s={s} />
      <GameConfirm open={ask} title={`Give ${p.name} away?`} message="She'll go to a new home and you'll choose another budgie. You keep your coins and her toys." variant="danger" onConfirm={() => { setAsk(false); stage.another(); }} onCancel={() => setAsk(false)} />
    </GameShell>
  );
}

function Kitchen({ stage, s }: { stage: Stage; s: Snap }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { muted } = useSound();
  const [open, setOpen] = useState<Open>(null);
  const p = s.pet;

  useEffect(() => stage.attach(canvas.current!), [stage]);
  useEffect(() => stage.audio.setMuted(muted), [stage, muted]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const at = e.target as HTMLElement;
      if (e.key === "Escape" && e.type === "keydown") setOpen(null);
      if (e.key !== " " || e.repeat || /INPUT|BUTTON|A/.test(at.tagName)) return;
      e.preventDefault();
      stage.space(e.type === "keydown");
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, [stage]);

  const free = p.adopted && p.alive && s.mode === "home";
  const Panel = open && free ? SHEETS[open] : null;
  const words = s.toast || (free && !open ? s.plea : "");
  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-paper text-ink landscape:flex-row">
      <div className="relative min-h-0 min-w-0 flex-1">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" role="img" aria-label={`${p.name}, your budgie, in the kitchen`} />
        <div className="pointer-events-none absolute inset-x-2 top-2 flex justify-center" aria-live="polite">
          {s.hazard ? (
            <Btn look="main" className="pointer-events-auto !bg-danger shadow-lg" onClick={() => stage.fixHazard()}>
              {s.hazard === "pan" ? "Smoke! Turn the pan off" : "The window is open! Shut it"}
            </Btn>
          ) : words ? (
            <p className="max-w-[340px] rounded-2xl border border-line bg-paper px-4 py-2 text-center text-[15px] font-semibold leading-tight shadow-lg">{words}</p>
          ) : null}
        </div>
      </div>
      <div className="flex h-[156px] shrink-0 flex-col justify-center border-t border-line bg-paper p-2 landscape:h-auto landscape:w-[236px] landscape:border-l landscape:border-t-0">
        {!p.adopted ? <Adopt stage={stage} pet={p} /> : !p.alive ? <Farewell stage={stage} pet={p} /> : s.mode === "home" ? <Care stage={stage} pet={p} open={setOpen} /> : <Task stage={stage} s={s} />}
      </div>
      {Panel && <Panel stage={stage} pet={p} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Care({ stage, pet, open }: { stage: Stage; pet: S.Pet; open: (o: Open) => void }) {
  const dark = pet.asleep && !pet.lights;
  const list: [IconName, string, number, () => void][] = [
    ["food", "Food", pet.food, () => open("food")],
    ["water", "Water", pet.water, () => stage.startWater()],
    ["clean", "Clean", pet.clean, () => stage.startClean()],
    ["play", "Play", pet.fun, () => open("play")],
    ["train", "Train", S.bondPart(pet), () => open("train")],
    ["light", dark ? "Light on" : "Light off", pet.rest, () => stage.lights()],
    ["check", "Check-up", pet.health, () => open("check")],
    ["shop", "Shop", -1, () => open("shop")],
  ];
  return (
    <div className="grid h-full grid-cols-4 grid-rows-2 gap-1.5 landscape:max-h-[340px] landscape:grid-cols-2 landscape:grid-rows-4">
      {list.map(([icon, label, value, go]) => (
        <button key={icon} type="button" aria-label={label} onClick={go} className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border bg-panel px-2 transition-transform active:scale-[.97] ${icon !== "train" && value >= 0 && value < 25 ? "border-danger text-danger" : "border-line"}`}>
          <Icon name={icon} size={22} />
          <span className="whitespace-nowrap text-[13px] font-bold leading-tight">{label}</span>
          {icon === "train" ? <span className="text-[12px] font-semibold leading-none text-muted">Trust {S.bondLevel(pet)}</span> : value >= 0 ? <Bar value={value} label={label} /> : <span className="text-[12px] font-semibold leading-none text-muted">{pet.coins} coins</span>}
        </button>
      ))}
    </div>
  );
}

const COLOURS: [S.Colour, string][] = [["green", "Green"], ["blue", "Blue"], ["violet", "Violet"], ["yellow", "Yellow"], ["snow", "White"]];

function Adopt({ stage, pet }: { stage: Stage; pet: S.Pet }) {
  const [name, setName] = useState("Kiwi");
  return (
    <form className="mx-auto grid w-full max-w-[420px] grid-cols-[minmax(0,1fr)] gap-2" onSubmit={(e) => { e.preventDefault(); stage.audio.wake(); stage.adopt(name, pet.colour); }}>
      <div className="flex justify-between gap-1" role="group" aria-label="Her colour">
        {COLOURS.map(([c, label]) => (
          <button key={c} type="button" aria-label={label} aria-pressed={pet.colour === c} onClick={() => stage.dress(c)} className={`grid h-[44px] min-w-0 flex-1 place-items-center rounded-xl border-2 ${pet.colour === c ? "border-accent" : "border-line"}`}>
            {/* dynamic: the colour of her feathers */}
            <span className="h-6 w-6 rounded-full border border-line" style={{ background: `linear-gradient(${PLUMAGE[c].face} 38%, ${PLUMAGE[c].body[1]} 42%)` }} />
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-[15px] font-semibold">
        Name
        <input value={name} maxLength={12} onChange={(e) => setName(e.target.value)} className="h-[44px] min-w-0 flex-1 select-text rounded-xl border border-line bg-panel px-3 text-[16px]" />
      </label>
      <button type="submit" className="min-h-[44px] rounded-xl bg-accent text-[16px] font-bold text-paper">Bring her home</button>
    </form>
  );
}

function Farewell({ stage, pet }: { stage: Stage; pet: S.Pet }) {
  const days = Math.max(1, Math.floor(pet.age) + 1);
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
      <h2 className="font-display text-[20px] font-bold">{pet.name} has died</h2>
      <p className="text-[15px] leading-snug">{pet.cause} She had {days} {days === 1 ? "day" : "days"} with you.</p>
      <Btn look="main" onClick={() => stage.another()}>Look after another budgie</Btn>
    </div>
  );
}

function Task({ stage, s }: { stage: Stage; s: Snap }) {
  const { lesson: l, cups: c } = s;
  let title = "";
  let text = "";
  if (s.mode === "water") {
    title = "Fresh water";
    text = "Hold on the dish to fill it. Let go in the green band.";
  } else if (s.mode === "clean") {
    title = "Clean her tray";
    text = "Rub every mess away with your finger.";
  } else if (s.mode === "ball") {
    title = `Ball: ${s.score} ${s.score === 1 ? "push" : "pushes"}`;
    text = "Tap where the ball should roll. She'll chase it.";
  } else if (s.mode === "flight") {
    title = s.over ? `She found ${s.score} millet` : `Millet: ${s.score}`;
    text = s.over ? `Best flight: ${s.pet.best}. Each one is a coin.` : "Hold to climb, let go to glide. Miss the pans and jars.";
  } else if (l) {
    title = l.done ? (l.gained ? "She's learning!" : "Not quite yet") : l.trick.name;
    text = l.done ? `You caught ${l.hits} of 5.${l.gained ? "" : " Try to click just as she does it."}` : `Click the moment she ${l.trick.cue}. ${l.hits} right, ${l.left} to go.`;
  } else if (c) {
    title = c.state === "over" ? `You found it ${c.won === 1 ? "once" : c.won === 2 ? "twice" : `${c.won} times`}` : `Cups, round ${c.round}`;
    text = c.state === "pick" ? "Which cup has the millet? Tap it." : c.state === "over" ? "Each one was worth 2 coins." : "Watch the millet.";
  }
  const over = s.over || l?.done || c?.state === "over";
  const again = () => (l ? stage.teach(l.trick.id) : c ? stage.startCups() : stage.startFlight());
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-1.5 text-center">
      <h2 className="font-display text-[19px] font-bold leading-tight">{title}</h2>
      <p className="min-h-[38px] text-[15px] leading-tight">{text}</p>
      <div className="flex gap-2 landscape:flex-col">
        {l && !l.done && <Btn look="main" className="flex-[2] !min-h-[56px] text-[19px]" onPointerDown={() => stage.click()} onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && stage.click()}>Click!</Btn>}
        {c?.state === "pick" && ["Left", "Middle", "Right"].map((n, i) => <Btn key={n} className="flex-1" onClick={() => stage.chooseCup(i)}>{n}</Btn>)}
        {over && <Btn look="main" className="flex-1" onClick={again}>Again</Btn>}
        {c?.state !== "pick" && <Btn className="flex-1" onClick={() => stage.home()}>{over || s.mode === "ball" ? "Done" : "Stop"}</Btn>}
      </div>
    </div>
  );
}
