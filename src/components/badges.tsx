"use client";

import { BookOpen, Flag, Gem, Leaf, Recycle, Search, Soup, type LucideIcon } from "lucide-react";
import { BADGES, isDone } from "@/lib/progress";
import { useDex } from "@/lib/store";
import { hold } from "./progress";

/** Each badge has its own silhouette, so they can be told apart without colour. */
const LOOK: Record<string, { icon: LucideIcon; shape: string; fill: string }> = {
  first: { icon: Search, shape: "M50 4a46 46 0 1 1 0 92 46 46 0 1 1 0-92Z", fill: "#ffc857" },
  plant: { icon: Leaf, shape: "M10 10h46c22 0 38 16 38 38v46H48C26 94 10 78 10 56Z", fill: "#8fd694" },
  eco: { icon: Recycle, shape: "M50 3 92 27v46L50 97 8 73V27Z", fill: "#6db3ee" },
  civic: { icon: Flag, shape: "M50 4c12 9 26 12 40 12 2 38-8 64-40 80C18 80 8 54 10 16 24 16 38 13 50 4Z", fill: "#ffa95c" },
  pantry: { icon: Soup, shape: "M30 6h40l24 24v40L70 94H30L6 70V30Z", fill: "#ff9d94" },
  rare: { icon: Gem, shape: "M50 2 98 50 50 98 2 50Z", fill: "#ffc857" },
  all: { icon: BookOpen, shape: "m50 2 13 12 18-3 4 18 14 12-8 16 4 18-17 6-9 16-17-6-17 6-9-16-17-6 4-18L1 41l14-12 4-18 18 3Z", fill: "#f0dfb6" },
};

export function Badges() {
  const { state, ready } = useDex();
  return (
    <ul className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-7 ${hold(ready)}`}>
      {BADGES.map((b) => {
        const { icon: Icon, shape, fill } = LOOK[b.id];
        const earned = isDone(b, state.events);
        return (
          <li key={b.id} className={`grid content-start justify-items-center rounded-xl border-2 px-2 py-4 text-center ${earned ? "border-ink bg-card" : "border-dashed border-edge"}`}>
            <div className={`relative grid size-24 place-items-center ${earned ? "" : "text-soft"}`}>
              <svg viewBox="-2 -2 104 104" className="absolute inset-0" aria-hidden>
                <path d={shape} fill={earned ? fill : "none"} stroke="currentColor" strokeWidth="2.5" strokeDasharray={earned ? undefined : "5 5"} strokeLinejoin="round" />
              </svg>
              <Icon size={34} strokeWidth={1.8} className={`relative ${earned ? "text-night" : ""}`} aria-hidden />
            </div>
            <h3 className="mt-3 text-lg">{b.name}</h3>
            <p className="text-[0.95rem]">{earned ? "Earned" : <>{b.how}<br /><span className="text-soft">{Math.min(b.count(state.events), b.goal)} of {b.goal}</span></>}</p>
          </li>
        );
      })}
    </ul>
  );
}
