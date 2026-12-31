"use client";

import { dailyFor, onDay, type Mission } from "@/lib/progress";
import { useDex } from "@/lib/store";
import { ScaleBar } from "./ui";

/** Keeps the space but hides values until this browser's saved data is known. */
export const hold = (ready: boolean) => (ready ? "" : "invisible");

export function DailyMission() {
  const { state, ready, today } = useDex();
  return (
    <div className={hold(ready)}>
      <MissionProgress mission={dailyFor(today)} count={dailyFor(today).count(onDay(state.events, today))} />
    </div>
  );
}

export function MissionProgress({ mission, count }: { mission: Mission; count: number }) {
  const done = count >= mission.goal;
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <h3 className="font-display text-2xl font-bold">{mission.title}</h3>
        {done ? <span className="stamp shrink-0">Done</span> : <span className="shrink-0 font-semibold">{mission.reward} XP</span>}
      </div>
      <p className="mt-1.5 max-w-prose">{mission.detail}</p>
      <div className="mt-3 flex items-center gap-3">
        <ScaleBar className="flex-1" value={count} max={mission.goal} label={mission.title} />
        <span className="tabular-nums">{Math.min(count, mission.goal)} of {mission.goal}</span>
      </div>
    </>
  );
}
