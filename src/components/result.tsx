"use client";

import { ArrowRight, Bookmark, BookOpen, Box, FileText, Share2, ThumbsDown, ThumbsUp, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { buildModel, canBuild, useBuild } from "@/lib/builder";
import { CATALOGUE } from "@/lib/catalogue";
import { MODULES } from "@/lib/modules";
import { shrink, toBlob } from "@/lib/image";
import { xpOf } from "@/lib/progress";
import { saveFind, setFeedback, useDex, type Find } from "@/lib/store";
import { toast } from "@/lib/toast";
import { cardNumber, DexCard, Emblem, rarityName } from "./dex-card";
import { Report } from "./report";
import { ModuleTag, ScaleBar } from "./ui";

const source = (find: Find) => (find.demo ? "Demo result, written by hand. No AI was used." : "Identified by Gemini from your photo.");

export function findAsText(find: Find) {
  return [
    `${find.objectName} (${find.module}, ${find.confidence}% confidence)`,
    `${rarityName(find.rarity)}: ${find.rarityReason}`,
    find.summary,
    "",
    "Next steps:",
    ...find.actions.map((a) => `- ${a}`),
    ...(find.whyItMatters ? ["", `Why this matters: ${find.whyItMatters}`, `Do this now: ${find.nextAction}`] : []),
    ...(find.safetyNote ? ["", `Note: ${find.safetyNote}`] : []),
    "",
    `${source(find)} | DEXVERSE ${cardNumber(find)}`,
  ].join("\n");
}

export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
    return true;
  } catch {
    toast("The browser blocked copying. Select the text and copy it yourself.", "error");
    return false;
  }
}

async function share(find: Find) {
  const text = findAsText(find);
  if (!navigator.share) return void copyText(text, "Summary copied");
  try {
    await navigator.share({ title: find.objectName, text });
  } catch (error) {
    if ((error as DOMException).name !== "AbortError") await copyText(text, "Summary copied");
  }
}

/** The encyclopedia part. Rows that aren't known are left out. */
function Encyclopedia({ find }: { find: Find }) {
  const { about } = find;
  const rows = about ? ([
    ["Made of", about.materials.join(", ")],
    ["Where you find it", about.foundIn],
    ["Its place in the world", about.significance],
  ] as const).filter(([, text]) => text.trim()) : [];
  return (
    <>
      <div className="grid gap-8 md:grid-cols-2 lg:gap-x-12">
        {about && about.facts.length > 0 && <Points title="Interesting facts" items={about.facts} />}
        {about && about.uses.length > 0 && <Points title="What it's used for" items={about.uses} />}
        {find.details.length > 0 && <Points title="What we noticed" items={find.details} />}
      </div>
      {rows.length > 0 && (
        <dl className="mt-10 grid gap-x-12 gap-y-5 border-t-3 border-ink pt-6 md:grid-cols-3">
          {rows.map(([term, text]) => <div key={term}><dt className="font-display text-xl font-bold">{term}</dt><dd className="mt-1 first-letter:uppercase">{text}</dd></div>)}
        </dl>
      )}
    </>
  );
}

function NextSteps({ actions }: { actions: string[] }) {
  return (
    <section>
      <h2 className="text-2xl">What to do next</h2>
      <ol className="mt-3 space-y-3">
        {actions.map((a, i) => (
          <li key={i} className="grid grid-cols-[2.25rem_1fr] items-start gap-3">
            <span aria-hidden className="grid size-9 place-items-center rounded-lg bg-(--m) font-bold text-white">{i + 1}</span>
            <span className="pt-1">{a}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** How this find can help the person and the people around them. */
function WhyThisMatters({ find }: { find: Find }) {
  const Icon = MODULES[find.module].icon;
  return (
    <section data-impact className="quest self-start">
      <h2 className="text-2xl">Why this matters</h2>
      <p className="mt-1 flex items-start gap-2 font-semibold text-(--m)"><Icon size={18} className="mt-1 shrink-0" aria-hidden /> {find.impactAreas?.join(", ")}</p>
      <p className="mt-3">{find.whyItMatters}</p>
      <p className="mt-4 flex gap-2.5 border-t border-rule pt-3.5"><ArrowRight size={20} className="mt-0.5 shrink-0 text-(--m)" aria-hidden /><span><strong>Do this now: </strong>{find.nextAction}</span></p>
    </section>
  );
}

function Points({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <h3 className="font-display text-2xl font-bold">{title}</h3>
      <ul className="mt-3 divide-y divide-rule border-y border-rule">{items.map((item, i) => <li key={i} className="py-2.5">{item}</li>)}</ul>
    </section>
  );
}

/** One catalogued find. `fresh` marks a scan that just finished: its card turns up once, and the long read waits behind a button. */
export function Result({ find, fresh = false, again, children }: { find: Find; fresh?: boolean; again?: ReactNode; children?: ReactNode }) {
  const { state } = useDex();
  const [reporting, setReporting] = useState(false);
  const [full, setFull] = useState(!fresh);
  const [keepPhoto, setKeepPhoto] = useState(state.prefs.keepPhotos);
  const saved = state.finds.some((f) => f.id === find.id);
  const rating = state.feedback[find.id];
  const unsure = find.confidenceLabel === "Low";
  const { state: build, model } = useBuild(find);
  // The 3D model goes on the card, unless the person chose their own photo. A find in My Dex only has a photo if they did.
  const card: Find = keepPhoto || !fresh ? { ...find, model } : { ...find, model, photo: model ? undefined : find.photo };

  const facts = [
    ["Discovery ID", cardNumber(find)],
    find.about?.classification.trim() ? ["Class", find.about.classification] : ["Dex", find.module],
    ["Rarity", rarityName(find.rarity)],
    ["Earned", `${xpOf(state.events, find.id)} XP`],
    ["Found", new Date(find.at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })],
    ["Guide entry", CATALOGUE.find((e) => e.id === find.entry)?.name ?? "Extra find"],
  ];

  useEffect(() => { if (canBuild(find)) void buildModel(find); }, [find]);

  async function save() {
    const photo = keepPhoto && find.photo ? await shrink(await toBlob(find.photo), 640) : undefined;
    saveFind({ ...find, model, photo });
  }

  return (
    <article data-module={find.module}>
      <div className="grid gap-6 md:grid-cols-2 lg:gap-x-12">
        <div>
          <div className="max-w-96"><DexCard find={card} reveal={fresh} building={build === "busy"} live /></div>
          <p className="mt-3 text-[0.95rem] text-soft">{source(find)}</p>
          {!find.demo && (
            <div role="status" className="mt-1 flex min-h-11 max-w-96 flex-wrap items-center justify-between gap-x-4 text-[0.95rem]">
              {build === "busy" ? "Making the 3D model…" : build === "failed" ? "The 3D model couldn't be made." : model && !card.photo ? "Drag the model to turn it." : ""}
              {build !== "busy" && (build === "failed" || model) && <button type="button" className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap font-semibold underline underline-offset-4" onClick={() => void buildModel(find)}><Box size={18} aria-hidden /> Make it again</button>}
            </div>
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 pr-10">
            <ModuleTag id={find.module} />
            {find.demo && <span className="rounded-md border border-edge px-2.5 py-0.5 text-[0.95rem] font-bold">Demo result</span>}
            {saved && <span className="stamp">Saved</span>}
          </div>
          <h1 tabIndex={-1} data-result-heading className="mt-4 text-4xl wrap-anywhere sm:text-5xl">{unsure ? `Possibly: ${find.objectName}` : find.objectName}</h1>
          <p className="mt-3 max-w-prose text-lg">{find.summary}</p>
          <div className="lcd mt-6 p-4 sm:p-5">
            <dl className="grid grid-cols-2 gap-x-5 gap-y-3">
              {facts.map(([term, value]) => <div key={term} className="min-w-0"><dt className="text-[0.9rem] font-semibold">{term}</dt><dd className="font-display text-lg font-bold leading-tight wrap-anywhere">{value}</dd></div>)}
            </dl>
            <p className="mb-1.5 mt-4 flex justify-between font-semibold"><span>{find.confidenceLabel} confidence</span><span className="tabular-nums">{find.confidence}%</span></p>
            <ScaleBar value={find.confidence} max={100} label="Confidence" />
          </div>
          <p className="mt-4 flex max-w-prose gap-3">
            <Emblem rarity={find.rarity} className="mt-0.5 size-6 text-accent" />
            <span><strong>{rarityName(find.rarity)}{find.rarity !== "unknown" && `, ${find.demo ? "set for this demo" : find.rarityVerified ? "checked against our list" : "estimated by Gemini"}`}. </strong>{find.rarityReason}</span>
          </p>
          {fresh && (
            <>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {!find.needsRescan && (saved
                  ? <Link href={`/dex/${find.id}`} className="btn btn-main"><BookOpen size={20} aria-hidden /> OPEN IN MY DEX</Link>
                  : <button type="button" className="btn btn-main" onClick={save}><Bookmark size={20} aria-hidden /> SAVE TO MY DEX</button>)}
                {again}
                <button type="button" className="btn" aria-expanded={full} onClick={() => setFull(!full)}>{full ? "HIDE FULL DETAILS" : "VIEW FULL DETAILS"}</button>
              </div>
              {!saved && !find.needsRescan && find.photo && (
                <label className="mt-2 flex min-h-11 items-center gap-2.5 text-[0.95rem]">
                  <input type="checkbox" className="size-5 accent-accent" checked={keepPhoto} onChange={(e) => setKeepPhoto(e.target.checked)} /> Put my photo on the saved card
                </label>
              )}
            </>
          )}
        </div>
      </div>

      {(find.needsRescan || unsure) && (
        <p className="mt-6 rounded-xl border border-accent bg-lift px-4 py-3">
          <strong>This is only a guess.</strong> For a better answer, move closer, fill the frame with one object, and use more light.
        </p>
      )}

      {find.safetyNote && (
        <p className="mt-8 flex gap-3 rounded-lg bg-lift px-4 py-3.5"><TriangleAlert size={22} className="mt-0.5 shrink-0 text-(--m)" aria-hidden /><span><strong>Before you act: </strong>{find.safetyNote}</span></p>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-2 lg:gap-x-12">
        {find.actions.length > 0 && <NextSteps actions={find.actions} />}
        {find.whyItMatters && <WhyThisMatters find={find} />}
      </div>

      {full && <div className="fade-in mt-10"><Encyclopedia find={find} /></div>}

      <div className="mt-8 flex flex-wrap gap-3">
        {find.module === "CivicDex" && !find.needsRescan && (
          <button type="button" className="btn" aria-expanded={reporting} onClick={() => setReporting(!reporting)}><FileText size={20} aria-hidden /> {reporting ? "Close the report" : "Prepare a report"}</button>
        )}
        <button type="button" className="btn" onClick={() => share(find)}><Share2 size={20} aria-hidden /> Share summary</button>
        {children}
      </div>
      {reporting && <Report find={find} />}

      <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-rule pt-5">
        <span id={`rate-${find.id}`}>Was this helpful?</span>
        <div role="group" aria-labelledby={`rate-${find.id}`} className="flex gap-2">
          {([["yes", "Yes", ThumbsUp], ["no", "No", ThumbsDown]] as const).map(([value, label, Icon]) => (
            <button key={value} type="button" aria-pressed={rating === value} onClick={() => setFeedback(find, value)} className={`btn ${rating === value ? "bg-ink! text-paper!" : ""}`}>
              <Icon size={18} aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
