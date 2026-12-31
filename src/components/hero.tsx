"use client";

import { BookOpen, ScanLine } from "lucide-react";
import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import type { ModelId } from "@/lib/models";
import { MODULES } from "@/lib/modules";
import { MODULE_IDS, type ModuleId } from "@/lib/scan-schema";
import { Model } from "./model";
import { DeviceTop, Slots } from "./ui";

const NAMES: Partial<Record<ModelId, string>> = { bottle: "Plastic bottle", pothole: "Pothole", pothos: "Pothos plant", tomatoes: "Tomatoes", moka: "Moka pot" };

/** Words, and the handheld itself. Its five keys are the Dexes, and pressing one brings that cartoon on screen. */
export function Hero() {
  const [dex, setDex] = useState<ModuleId>("EcoDex");
  const { model, gives } = MODULES[dex];

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = MODULE_IDS[(MODULE_IDS.indexOf(dex) + step + MODULE_IDS.length) % MODULE_IDS.length];
    setDex(next);
    e.currentTarget.querySelector<HTMLElement>(`#tab-${next}`)?.focus();
  }

  return (
    <section className="hero">
      <div>
        <h1 className="hero-title"><span className="block">Your World.</span><span className="block text-deep">Your Dex.</span></h1>
        <p className="mt-5 max-w-[34ch] text-xl text-soft">Discover the extraordinary hidden in everyday things.</p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/scan" className="btn btn-main min-h-14 px-6 text-lg"><ScanLine size={22} aria-hidden /> START DISCOVERING</Link>
          <Link href="/dex" className="btn min-h-14 px-6 text-lg"><BookOpen size={22} aria-hidden /> EXPLORE YOUR DEX</Link>
        </div>
      </div>
      <div className="device">
        <DeviceTop>Field scanner</DeviceTop>
        <div className="px-4">
          <div id="hero-stage" role="tabpanel" aria-labelledby={`tab-${dex}`} data-module={dex} data-stage className="screen hero-stage tile">
            <Model key={model} subject={model} title={NAMES[model]?.toLowerCase()} lead className="absolute inset-0" />
          </div>
          <div className="lcd mt-3 min-h-31 px-4 py-3">
            <div key={dex} className="lcd-on">
              <p className="pixel flex justify-between gap-3 text-xl"><span>{NAMES[model]}</span><span className="font-display text-base font-bold">{dex}</span></p>
              <p className="mt-1 leading-snug">{gives}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 px-4 pb-7 pt-4">
          <div role="tablist" aria-label="The five Dexes" onKeyDown={onKeyDown} className="grid flex-1 grid-cols-5 gap-2">
            {MODULE_IDS.map((id) => {
              const Icon = MODULES[id].icon;
              return <button key={id} id={`tab-${id}`} type="button" role="tab" aria-label={id} title={id} data-module={id} aria-selected={id === dex} aria-controls="hero-stage" tabIndex={id === dex ? 0 : -1} onClick={() => setDex(id)} className="key"><Icon size={24} aria-hidden /></button>;
            })}
          </div>
          <Slots />
        </div>
      </div>
    </section>
  );
}
