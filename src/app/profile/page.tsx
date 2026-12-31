import type { Metadata } from "next";
import { Badges } from "@/components/badges";
import { DexStats, PlayerCard, RecentActivity } from "@/components/player";
import { Settings } from "@/components/settings";

export const metadata: Metadata = { title: "Profile", description: "Your level, badges and scan preferences, and where your data goes." };

const PRIVACY = [
  ["Saved finds, progress and profile", "Kept in this browser's local storage. They don't sync, and clearing your browser data deletes them."],
  ["Photos", "A scan sends a resized copy, without location metadata, through this app's server to Google Gemini, once to identify it and once to design its 3D model. DEXVERSE doesn't store it. Google's own API terms apply to what Gemini receives."],
  ["Demo scans", "Use built-in artwork and text. Nothing leaves your device."],
  ["Location", "Only requested if you ask for it while preparing a CivicDex report. It goes into the draft and isn't stored."],
];

export default function ProfilePage() {
  return (
    <>
      <PlayerCard />
      <section className="mt-14">
        <h2 className="mb-6 text-3xl">Achievements</h2>
        <Badges />
      </section>
      <div className="halves mt-14"><DexStats /><RecentActivity /></div>
      <div className="mt-14"><Settings /></div>
      <section className="mt-14">
        <h2 className="text-3xl">Where your data goes</h2>
        <dl className="mt-5 grid gap-x-12 lg:grid-cols-2">
          {PRIVACY.map(([term, text]) => (
            <div key={term} className="border-t border-rule py-4"><dt className="font-semibold">{term}</dt><dd className="mt-1 max-w-prose">{text}</dd></div>
          ))}
        </dl>
      </section>
    </>
  );
}
