"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { completion } from "@/lib/catalogue";
import { MODULES } from "@/lib/modules";
import { BADGES, dayKey, isDone, levelOf, totalXp, XP, type DexEvent } from "@/lib/progress";
import { MODULE_IDS } from "@/lib/scan-schema";
import { AVATARS, NAME_MAX, setProfile, useDex, type Profile } from "@/lib/store";
import { Avatar } from "./avatar";
import { hold } from "./progress";
import { Dialog, ScaleBar } from "./ui";

function EditProfile({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const [draft, setDraft] = useState(profile);
  return (
    <Dialog label="Edit your profile" wide={false} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); setProfile(draft); onClose(); }}>
        <h2 className="pr-10 text-2xl">Edit your profile</h2>
        <label className="mt-5 block font-semibold">Name
          <input className="field mt-1 font-normal" value={draft.name} maxLength={NAME_MAX} autoComplete="nickname" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </label>
        <fieldset className="mt-5">
          <legend className="font-semibold">Avatar</legend>
          <div className="mt-2 grid grid-cols-4 gap-3">
            {AVATARS.map((id) => (
              <label key={id} className="relative rounded-xl has-checked:outline-3 has-checked:outline-offset-2 has-checked:outline-device has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink">
                <input type="radio" name="avatar" className="absolute inset-0 opacity-0" aria-label={id === "snakeplant" ? "Snake plant" : id} checked={draft.avatar === id} onChange={() => setDraft({ ...draft, avatar: id })} />
                <Avatar id={id} className="aspect-square w-full" />
              </label>
            ))}
          </div>
        </fieldset>
        <p className="mt-4 text-[0.95rem] text-soft">Both stay in this browser. Nobody else sees them.</p>
        <button type="submit" className="btn btn-main mt-5">Save profile</button>
      </form>
    </Dialog>
  );
}

/** The player's own device: who they are, their level, and the numbers. */
export function PlayerCard() {
  const { state, ready } = useDex();
  const [editing, setEditing] = useState(false);
  const xp = totalXp(state.events);
  const { level, title, into, size } = levelOf(xp);
  const { found, total } = completion(state.finds);
  const stats = [["Total XP", xp], ["Discoveries", state.finds.length], ["Guide filled", `${Math.round((found / total) * 100)}%`], ["Badges", `${BADGES.filter((b) => isDone(b, state.events)).length} of ${BADGES.length}`]];
  return (
    <section aria-label="Player" className={`device p-4 pb-7 sm:p-6 sm:pb-8 ${hold(ready)}`}>
      <div className="grid gap-5 lg:grid-cols-[auto_1fr_1.1fr] lg:items-center lg:gap-8">
        <div className="flex items-center gap-4 lg:contents">
          <Avatar id={state.profile.avatar} className="size-24 border-4 border-night sm:size-32" />
          <div className="min-w-0">
            <h1 className="text-3xl wrap-anywhere sm:text-5xl">{state.profile.name}</h1>
            <p className="mt-1 text-lg font-semibold">Level {level}, {title}</p>
            <button type="button" className="btn mt-3" onClick={() => setEditing(true)}><Pencil size={18} aria-hidden /> Edit</button>
          </div>
        </div>
        <div className="lcd p-4 sm:p-5">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
            {stats.map(([term, value]) => <div key={term}><dt className="text-[0.95rem] font-semibold">{term}</dt><dd className="font-display text-2xl font-bold leading-tight">{value}</dd></div>)}
          </dl>
          <ScaleBar className="mt-4" value={into} max={size} label={`Progress to level ${level + 1}`} />
          <p className="mt-1.5 text-[0.95rem] font-semibold tabular-nums">{size - into} XP to level {level + 1}</p>
        </div>
      </div>
      {editing && <Dialogs><EditProfile profile={state.profile} onClose={() => setEditing(false)} /></Dialogs>}
    </section>
  );
}

/** Puts a dialog back on paper colours when it opens from inside the red device. */
const Dialogs = ({ children }: { children: React.ReactNode }) => <div className="text-ink [--color-accent:var(--color-deep)]">{children}</div>;

export function DexStats() {
  const { state, ready } = useDex();
  return (
    <section className={hold(ready)}>
      <h2 className="text-3xl">Dex by Dex</h2>
      <ul className="mt-5 border-b border-rule">
        {MODULE_IDS.map((id) => {
          const Icon = MODULES[id].icon;
          const { found, total } = completion(state.finds, id);
          const count = state.finds.filter((f) => f.module === id).length;
          return (
            <li key={id} data-module={id} className="border-t border-rule py-3.5">
              <p className="mb-2 flex items-center gap-2 font-semibold"><Icon size={20} className="text-(--m)" aria-hidden /> {id} <span className="ml-auto tabular-nums">{count} {count === 1 ? "find" : "finds"}, {found} of {total}</span></p>
              <ScaleBar value={found} max={total} label={`${id} entries found`} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const DID: Record<DexEvent["type"], string> = { scan: "Scanned", save: "Saved", report: "Reported", feedback: "Rated" };

export function RecentActivity() {
  const { state, ready, today } = useDex();
  const events = state.events.slice(-8).reverse();
  const yesterday = dayKey(new Date(Date.parse(`${today}T12:00:00`) - 86_400_000));
  const when = (day: string) => (day === today ? "Today" : day === yesterday ? "Yesterday" : new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" }));
  return (
    <section className={hold(ready)}>
      <h2 className="text-3xl">Recent activity</h2>
      {events.length ? (
        <ul className="mt-5 border-b border-rule">
          {events.map((e) => (
            <li key={e.type + e.key} className="flex items-baseline justify-between gap-4 border-t border-rule py-3">
              <span className="min-w-0"><span className="font-semibold wrap-anywhere">{DID[e.type]} {e.name ?? state.finds.find((f) => f.id === e.key)?.objectName ?? `a ${e.module} find`}</span><span className="block text-[0.95rem] text-soft">{when(e.day)}</span></span>
              <span className="shrink-0 font-semibold tabular-nums">+{XP[e.type]} XP</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-soft">Nothing yet. Your first scan starts the log.</p>}
    </section>
  );
}
