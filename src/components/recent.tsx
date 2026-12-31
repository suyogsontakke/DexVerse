"use client";

import { ScanLine } from "lucide-react";
import Link from "next/link";
import { completion } from "@/lib/catalogue";
import { MODULES } from "@/lib/modules";
import { MODULE_IDS } from "@/lib/scan-schema";
import { useDex } from "@/lib/store";
import { CardLink } from "./dex-card";
import { DailyMission, hold } from "./progress";
import { Ring, ScaleBar } from "./ui";

/** The five Dexes with what has been found in each. */
export function Categories() {
  const { state, ready } = useDex();
  return (
    <section>
      <h2 className="text-3xl sm:text-4xl">Five Dexes to fill</h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {MODULE_IDS.map((id) => {
          const { icon: Icon, scope } = MODULES[id];
          const count = state.finds.filter((f) => f.module === id).length;
          const { found, total } = completion(state.finds, id);
          return (
            <li key={id}>
              <Link href={`/dex?dex=${id}`} data-module={id} className="dex-tile h-full grid-cols-[auto_1fr] items-center lg:grid-cols-1">
                <span className="dex-icon"><Icon size={28} aria-hidden /></span>
                <span className="min-w-0"><span className="block font-display text-xl font-bold leading-tight text-(--m)">{id}</span><span className="block text-[0.95rem] leading-snug text-soft">{scope}</span></span>
                <span className={`col-span-full ${hold(ready)}`}>
                  <span className="mb-1.5 flex justify-between text-[0.95rem] font-semibold tabular-nums"><span>{count} {count === 1 ? "find" : "finds"}</span><span>{found} of {total}</span></span>
                  <ScaleBar value={found} max={total} label={`${id} entries found`} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function RecentFinds() {
  const { state, ready } = useDex();
  return (
    <section className={hold(ready)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="text-3xl sm:text-4xl">Recent discoveries</h2>
        {state.finds.length > 0 && <Link href="/dex" className="text-link">Open My Dex</Link>}
      </div>
      {state.finds.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-5 lg:grid-cols-4 lg:gap-8">
          {state.finds.slice(0, 4).map((f) => <CardLink key={f.id} find={f} />)}
        </div>
      ) : (
        <div className="lcd mt-6 flex flex-wrap items-center justify-between gap-5 p-6">
          <div><p className="pixel text-2xl">No discoveries yet</p><p className="mt-1">Your first scan appears here as a card.</p></div>
          <Link href="/scan" className="btn"><ScanLine size={20} aria-hidden /> Scan something</Link>
        </div>
      )}
    </section>
  );
}

export function DailyQuest() {
  return (
    <section className="flex flex-col">
      <h2 className="text-3xl sm:text-4xl">Daily mission</h2>
      <div className="quest quest-red mt-6 flex-1">
        <DailyMission />
        <p className="mt-4 text-[0.95rem] text-soft">A new one starts at midnight. <Link href="/missions" className="font-semibold text-accent underline underline-offset-4">See all missions</Link></p>
      </div>
    </section>
  );
}

export function CollectionProgress() {
  const { state, ready } = useDex();
  const { found, total } = completion(state.finds);
  return (
    <section className="flex flex-col">
      <h2 className="text-3xl sm:text-4xl">Collection progress</h2>
      <div className={`lcd mt-6 flex flex-1 flex-wrap items-center gap-6 p-5 [--ring:var(--color-lcd-ink)] ${hold(ready)}`}>
        <Ring value={found} max={total} label="Guide entries found" className="w-36" />
        <div className="min-w-44 flex-1">
          <p className="font-display text-xl font-bold">{state.finds.length} {state.finds.length === 1 ? "discovery" : "discoveries"} saved</p>
          <ul className="mt-2 grid gap-1.5">
            {MODULE_IDS.map((id) => {
              const part = completion(state.finds, id);
              return <li key={id} className="grid grid-cols-[5.2rem_1fr_3.2rem] items-center gap-2 text-[0.95rem] font-semibold"><span>{id}</span><ScaleBar value={part.found} max={part.total} label={`${id} progress`} /><span className="text-right tabular-nums">{part.found}/{part.total}</span></li>;
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
