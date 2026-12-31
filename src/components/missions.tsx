"use client";

import { finished, inWeek, isDone, MISSIONS, weeklyFor, XP } from "@/lib/progress";
import { useDex } from "@/lib/store";
import { hold, MissionProgress } from "./progress";

export function WeeklyMission() {
  const { state, ready, today } = useDex();
  const mission = weeklyFor(today);
  return <div className={hold(ready)}><MissionProgress mission={mission} count={mission.count(inWeek(state.events, today))} /></div>;
}

/** Missions without a deadline. Finished ones move to the completed list. */
export function MissionList() {
  const { state, ready } = useDex();
  const open = MISSIONS.filter((m) => !isDone(m, state.events));
  return (
    <ul className={`grid gap-x-12 gap-y-5 lg:grid-cols-2 ${hold(ready)}`}>
      {open.map((m) => <li key={m.id} className="quest"><MissionProgress mission={m} count={m.count(state.events)} /></li>)}
      {!open.length && <li className="quest"><p className="font-display text-2xl font-bold">All field quests done</p><p className="mt-1.5">The daily and weekly missions keep coming.</p></li>}
    </ul>
  );
}

const SHOWN = 8;
const dayName = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });

export function CompletedMissions() {
  const { state, ready } = useDex();
  const done = [
    ...MISSIONS.filter((m) => isDone(m, state.events)).map((mission) => ({ mission, when: "Field quest" })),
    ...finished(state.events).map(({ mission, day }) => ({ mission, when: mission.id.startsWith("w-") ? `Week of ${dayName(day)}` : dayName(day) })),
  ];
  return (
    <section className={hold(ready)}>
      <h2 className="text-3xl">Completed</h2>
      {done.length ? (
        <>
          <ul className="mt-5 border-b border-rule">
            {done.slice(0, SHOWN).map(({ mission, when }) => (
              <li key={mission.id + when} className="flex items-baseline justify-between gap-4 border-t border-rule py-3"><span><span className="font-semibold">{mission.title}</span><span className="block text-[0.95rem] text-soft">{when}</span></span><span className="shrink-0 font-semibold tabular-nums">+{mission.reward} XP</span></li>
            ))}
          </ul>
          {done.length > SHOWN && <p className="mt-3 text-soft">And {done.length - SHOWN} more before these.</p>}
        </>
      ) : <p className="mt-4 text-soft">Nothing here yet. Today&apos;s mission is a good first one.</p>}
    </section>
  );
}

export function HowXp() {
  return (
    <section>
      <h2 className="text-3xl">How you earn XP</h2>
      <dl className="mt-5 border-b border-rule">
        {([["Scan something", XP.scan], ["Save a find", XP.save], ["Prepare a civic report", XP.report], ["Rate a result", XP.feedback]] as const).map(([label, xp]) => (
          <div key={label} className="flex justify-between border-t border-rule py-3"><dt>{label}</dt><dd className="font-semibold tabular-nums">{xp} XP</dd></div>
        ))}
      </dl>
      <p className="mt-3 text-[0.95rem] text-soft">Each find pays once per action.</p>
    </section>
  );
}
