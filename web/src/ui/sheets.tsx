import { useState } from "react";
import { PLUMAGE } from "../game/art";
import * as S from "../game/sim";
import type { Stage } from "../game/stage";
import { Bar, Btn, Pic, Sheet } from "./bits";

interface Props {
  stage: Stage;
  pet: S.Pet;
  onClose: () => void;
}

const TILE = "flex min-h-[66px] flex-col items-center justify-center gap-0.5 rounded-xl border border-line bg-panel px-1 py-1.5 text-center text-[13px] font-semibold leading-tight active:scale-[.97] transition-transform";

export function FoodSheet({ stage, pet, onClose }: Props) {
  return (
    <Sheet title="What will she eat?" onClose={onClose}>
      <div className="grid grid-cols-4 gap-2">
        {S.FOODS.map((f) => (
          <button key={f.id} type="button" className={TILE} onClick={() => { stage.feed(f); onClose(); }}>
            <Pic id={f.id} />
            {f.name}
          </button>
        ))}
      </div>
      <p className="pt-2 text-[14px] leading-tight text-muted">{pet.food > 92 ? "She's full, but there's always room for millet." : "Give her different foods. Some human foods are poison to her."}</p>
    </Sheet>
  );
}

const GAMES = [
  { id: "ball", name: "Ball", text: "Roll it. She chases." },
  { id: "flight", name: "Flight", text: "Fly for millet." },
  { id: "cups", name: "Cups", text: "Find the treat." },
] as const;

export function PlaySheet({ stage, onClose }: Props) {
  const start = { ball: () => stage.startBall(), flight: () => stage.startFlight(), cups: () => stage.startCups() };
  return (
    <Sheet title="Play with her" onClose={onClose}>
      <div className="grid grid-cols-3 gap-2">
        {GAMES.map((x) => (
          <button key={x.id} type="button" className={`${TILE} min-h-[104px]`} onClick={() => { onClose(); start[x.id](); }}>
            <Pic id={x.id} size={44} />
            <span className="text-[15px] font-bold">{x.name}</span>
            <span className="text-[12px] font-medium text-muted">{x.text}</span>
          </button>
        ))}
      </div>
      <p className="pt-2 text-[14px] leading-tight text-muted">You can also stroke her with your finger any time.</p>
    </Sheet>
  );
}

export function TrainSheet({ stage, pet, onClose }: Props) {
  const [id, setId] = useState<S.TrickId>("step");
  const [word, setWord] = useState(pet.word);
  const level = S.bondLevel(pet);
  const trick = S.TRICKS.find((t) => t.id === id)!;
  const skill = pet.tricks[id] ?? 0;
  const locked = level < trick.bond;
  return (
    <Sheet title="Train her" onClose={onClose} extra={<span className="text-[14px] font-semibold text-muted">Trust {level}</span>}>
      <div className="grid grid-cols-3 gap-2">
        {S.TRICKS.map((t) => {
          const n = pet.tricks[t.id] ?? 0;
          return (
            <button key={t.id} type="button" aria-pressed={t.id === id} onClick={() => setId(t.id)} className={`min-h-[54px] rounded-xl border px-1 text-[13px] font-bold leading-tight ${t.id === id ? "border-accent bg-panel" : "border-line"} ${level < t.bond ? "text-muted" : ""}`}>
              {t.name}
              <span className="mt-1 flex justify-center gap-[3px]" role="img" aria-label={`Skill ${n} of 5`}>
                {level < t.bond ? <span className="text-[12px] font-medium">Trust {t.bond}</span> : [1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-[7px] w-[7px] rounded-full ${n >= i ? "bg-accent" : n >= i - 0.5 ? "bg-warning" : "bg-line"}`} />)}
              </span>
            </button>
          );
        })}
      </div>
      {id === "talk" && !locked && (
        <label className="mt-2 flex items-center gap-2 text-[14px] font-semibold">
          Her word
          <input value={word} maxLength={16} onChange={(e) => setWord(e.target.value)} onBlur={() => stage.setWord(word)} className="h-[44px] min-w-0 flex-1 select-text rounded-xl border border-line bg-panel px-3 text-[16px]" />
        </label>
      )}
      <p className="min-h-[21px] py-2 text-[14px] leading-tight text-muted">
        {locked ? `Look after her until her trust is ${trick.bond}.` : skill === 0 ? "Teach her first. Then you can ask for it." : skill >= 5 ? "She knows this one by heart." : "The more she practises, the more often she'll do it."}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Btn look="main" disabled={locked} onClick={() => { stage.setWord(word); onClose(); stage.teach(id); }}>Teach</Btn>
        <Btn disabled={locked || skill === 0} onClick={() => { stage.setWord(word); onClose(); stage.perform(id); }}>Ask her</Btn>
      </div>
    </Sheet>
  );
}

const TIPS = [
  "Change her water every day.",
  "Mix pellets, seed, greens and fruit.",
  "Never give avocado or chocolate.",
  "Keep her away from smoke and draughts.",
  "Turn the light off at night.",
  "Fluffed up with sleepy eyes? She's ill.",
];

export function CheckSheet({ stage, pet, onClose }: Props) {
  const [tab, setTab] = useState<"health" | "tips" | "album">("health");
  const [name, setName] = useState(pet.name);
  const ill = pet.ill;
  const low = S.NEEDS.filter((n) => pet[n] < 30);
  const words: Record<S.Need, string> = { food: "food", water: "fresh water", fun: "some fun", clean: "a clean cage", rest: "sleep" };
  return (
    <Sheet title="Check-up" onClose={onClose}>
      <div className="mb-1.5 grid grid-cols-3 gap-1 rounded-xl bg-panel p-0.5">
        {([["health", "Health"], ["tips", "Care tips"], ["album", "Album"]] as const).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-[44px] rounded-lg text-[14px] font-bold ${tab === k ? "bg-paper text-ink" : "text-muted"}`}>{l}</button>
        ))}
      </div>
      <div className="min-h-[150px]">
        {tab === "health" && (
          <div className="grid gap-2 text-[14px]">
            <div className="grid grid-cols-[64px_1fr] items-center gap-2 font-semibold">
              Health <Bar value={pet.health} label="Health" />
              Trust {S.bondLevel(pet)} <Bar value={S.bondPart(pet)} label="Trust" />
            </div>
            <p className="min-h-[52px] leading-tight">
              {ill ? <><b>She has {S.ILLS[ill.kind].name}.</b> {S.ILLS[ill.kind].why} {ill.wait > 0 ? "The medicine is working. She can have the next dose soon." : ill.doses ? "She's ready for her last dose." : "She needs two doses."}</>
                : low.length ? `She isn't ill, but she needs ${low.map((n) => words[n]).join(" and ")}.` : pet.health < 90 ? "She's getting stronger." : "She's bright, smooth and healthy."}
            </p>
            <Btn look="main" disabled={!ill || ill.wait > 0} onClick={() => { stage.medicine(); onClose(); }}>{ill && ill.wait > 0 ? "Next dose soon" : "Give medicine"}</Btn>
          </div>
        )}
        {tab === "tips" && <ul className="grid gap-1 text-[14px] leading-snug">{TIPS.map((t) => <li key={t}>{t}</li>)}</ul>}
        {tab === "album" && (
          <div className="grid gap-2 text-[14px]">
            <label className="flex items-center gap-2 font-semibold">
              Name
              <input value={name} maxLength={12} onChange={(e) => setName(e.target.value)} onBlur={() => stage.rename(name)} className="h-[44px] min-w-0 flex-1 select-text rounded-xl border border-line bg-panel px-3 text-[16px]" />
            </label>
            {pet.past.length ? (
              <ul className="grid gap-1" aria-label="Budgies you remember">
                {pet.past.slice(0, 4).map((p, i) => (
                  <li key={`${p.name}${i}`} className="flex items-center gap-2">
                    {/* dynamic: her own colour */}
                    <span className="h-3 w-3 rounded-full" style={{ background: PLUMAGE[p.colour].body[1] }} />
                    <b>{p.name}</b> {p.days} {p.days === 1 ? "day" : "days"}, {p.tricks} {p.tricks === 1 ? "trick" : "tricks"}
                  </li>
                ))}
              </ul>
            ) : <p className="text-muted">{pet.name} is {Math.floor(pet.age) + 1} {pet.age < 1 ? "day" : "days"} with you. Best flight: {pet.best} millet.</p>}
          </div>
        )}
      </div>
    </Sheet>
  );
}

export function ShopSheet({ stage, pet, onClose }: Props) {
  return (
    <Sheet title="For her kitchen" onClose={onClose} extra={<span className="text-[15px] font-bold">{pet.coins} coins</span>}>
      <div className="grid grid-cols-4 gap-2">
        {S.ITEMS.map((it) => {
          const own = pet.owned.includes(it.id);
          return (
            <button key={it.id} type="button" className={`${TILE} ${!own && pet.coins < it.cost ? "opacity-55" : ""}`} onClick={() => stage.buy(it)}>
              <Pic id={it.id} size={30} />
              {it.name}
              <span className="text-[12px] font-bold text-accent">{own ? (it.wall ? (pet.wall === it.id ? "In use" : "Use") : "Yours") : it.cost}</span>
            </button>
          );
        })}
      </div>
      <p className="pt-2 text-[14px] leading-tight text-muted">Toys keep her happy for longer. Care and play earn coins.</p>
    </Sheet>
  );
}
