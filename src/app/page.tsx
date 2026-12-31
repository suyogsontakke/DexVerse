import Link from "next/link";
import { DexCard, Emblem, rarityName } from "@/components/dex-card";
import { Hero } from "@/components/hero";
import { Categories, CollectionProgress, DailyQuest, RecentFinds } from "@/components/recent";
import { DEMOS, type DemoId } from "@/lib/demos";
import type { Rarity } from "@/lib/rarity";
import type { Find } from "@/lib/store";

const STEPS = [
  ["Scan", "Take or upload a photo of one thing near you."],
  ["Discover", "See what it probably is, and what to do next."],
  ["Collect", "Save it as a card, earn XP and fill your five Dexes."],
];

const LEVELS: [Rarity, string][] = [
  ["common", "Things you meet every day."],
  ["uncommon", "Worth a second look."],
  ["rare", "Full-art card. Few people ever find one."],
  ["legendary", "Full-art card. Once in a lifetime."],
];

const example = (id: DemoId): Find => ({ ...DEMOS[id], id: `example-${id}`, no: 0, demo: id, at: "2026-12-31T12:00:00Z" });

export default function Home() {
  return (
    <>
      <Hero />

      <div className="space-y-16 pb-20 lg:space-y-24 lg:pb-28">
        <Categories />
        <RecentFinds />
        <div className="halves"><DailyQuest /><CollectionProgress /></div>
      </div>

      <section className="dark-panel bleed">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
          <div className="halves items-center">
            <div>
              <h2 className="text-4xl sm:text-5xl">Every find becomes a card</h2>
              <p className="mt-5 max-w-[42ch] text-lg text-soft">Most cards are clean and simple. When a find is rare, its picture takes over the whole card.</p>
              <Link href="/scan#demo" className="btn mt-7">Reveal these two yourself</Link>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:gap-12">
              <div data-stage className="w-full"><DexCard find={example("can")} /></div>
              <div data-stage className="w-full"><DexCard find={example("moldavite")} /></div>
            </div>
          </div>
          <div className="halves mt-20 border-t border-line pt-12 lg:mt-28">
            <div>
              <h2 className="text-3xl sm:text-4xl">How rare is it?</h2>
              <p className="mt-4 max-w-[46ch] text-soft">Every clear scan gets a rarity, based on how often people come across that kind of thing. Most are estimates, and the ones on our curated list are marked as checked. A photo never proves value or authenticity.</p>
            </div>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-9 lg:gap-x-12">
              {LEVELS.map(([rarity, text]) => (
                <li key={rarity} className="flex flex-col gap-3">
                  <Emblem rarity={rarity} className="size-9" />
                  <div><h3 className="text-xl">{rarityName(rarity)}</h3><p className="mt-1 text-[0.95rem] text-soft">{text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="pt-16 lg:pt-24">
        <section className="halves">
          <div>
            <h2 className="text-4xl sm:text-5xl">How it works</h2>
            <p className="mt-5 max-w-[46ch] text-soft">Scanning earns 10 XP and saving a card earns 15 XP. Your first verified rare find also unlocks the Rare Eye badge.</p>
          </div>
          <ol className="grid gap-9">
            {STEPS.map(([name, text]) => (
              <li key={name} className="border-t-3 border-ink pt-5"><h3 className="font-display text-3xl font-bold">{name}</h3><p className="mt-3 text-soft">{text}</p></li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
