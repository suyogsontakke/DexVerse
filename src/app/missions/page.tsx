import type { Metadata } from "next";
import { Badges } from "@/components/badges";
import { CompletedMissions, HowXp, MissionList, WeeklyMission } from "@/components/missions";
import { DailyMission } from "@/components/progress";

export const metadata: Metadata = { title: "Missions", description: "Daily, weekly and field quests, with XP and badges as you go." };

export default function MissionsPage() {
  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Missions</h1>
      <p className="mt-2 max-w-prose text-lg">Quests for curious people. Progress counts by itself as you scan, save and report.</p>
      <div className="halves mt-8 gap-y-8!">
        <section className="flex flex-col">
          <h2 className="text-3xl">Today</h2>
          <div className="quest quest-red mt-5 flex-1"><DailyMission /></div>
          <p className="mt-2 text-[0.95rem] text-soft">Changes at midnight.</p>
        </section>
        <section className="flex flex-col">
          <h2 className="text-3xl">This week</h2>
          <div className="quest quest-red mt-5 flex-1"><WeeklyMission /></div>
          <p className="mt-2 text-[0.95rem] text-soft">Changes every Monday.</p>
        </section>
      </div>
      <section className="mt-14">
        <h2 className="mb-5 text-3xl">Field quests</h2>
        <MissionList />
      </section>
      <section className="mt-14">
        <h2 className="mb-6 text-3xl">Badges</h2>
        <Badges />
      </section>
      <div className="halves mt-14"><CompletedMissions /><HowXp /></div>
    </>
  );
}
