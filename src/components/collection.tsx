"use client";

import { ChevronLeft, ChevronRight, LayoutGrid, List, ScanLine, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CATALOGUE, completion, type Entry } from "@/lib/catalogue";
import { MODULES } from "@/lib/modules";
import { xpOf } from "@/lib/progress";
import { RARITIES, type Rarity } from "@/lib/rarity";
import { MODULE_IDS, type ModuleId } from "@/lib/scan-schema";
import { clearFinds, useDex, type Find } from "@/lib/store";
import { CardImage, cardNumber, Emblem, rarityName } from "./dex-card";
import { hold } from "./progress";
import { Silhouette } from "./silhouette";
import { ConfirmButton, Dialog, Ring } from "./ui";

type Slot = { key: string; name: string; module: ModuleId; rarity: Rarity; find?: Find; entry?: Entry };
type Show = "all" | "found" | "missing";
type Sort = "recent" | "name" | "rarity";

const PER_PAGE = 12;
const SHOWS: [Show, string][] = [["all", "All"], ["found", "Found"], ["missing", "Not found"]];
const RIBBONS = ["common", "uncommon", "rare", "legendary"] as const;

/** Every saved find, then every guide entry that no find fills yet. */
function slotsOf(finds: Find[]): Slot[] {
  const filled = new Set(finds.map((f) => f.entry));
  return [
    ...finds.map((f) => ({ key: f.id, name: f.objectName, module: f.module, rarity: f.rarity, find: f })),
    ...CATALOGUE.filter((e) => !filled.has(e.id)).map((e) => ({ key: e.id, name: e.name, module: e.module, rarity: e.rarity, entry: e })),
  ];
}

function Hint({ entry }: { entry: Entry }) {
  return (
    <>
      <p className="font-display text-2xl font-bold leading-tight">{entry.name}</p>
      <p className="mt-1 font-semibold text-soft">Not found yet, {entry.module}</p>
      <p className="mt-3">{entry.hint}</p>
      <Link href="/scan" className="btn btn-main mt-4"><ScanLine size={20} aria-hidden /> Go and scan one</Link>
    </>
  );
}

export function Collection() {
  const { state, ready } = useDex();
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [module, setModule] = useState<ModuleId | null>(MODULE_IDS.find((m) => m === params.get("dex")) ?? null);
  const [rarity, setRarity] = useState<Rarity | null>(null);
  const [sort, setSort] = useState<Sort>("recent");
  const [asList, setAsList] = useState(false);
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [asking, setAsking] = useState<Entry | null>(null);

  // Links from before each find had its own page.
  const old = params.get("find");
  useEffect(() => { if (old) router.replace(`/dex/${old}`); }, [old, router]);

  /** Every filter goes back to the first page. */
  const filter = <T,>(set: (value: T) => void) => (value: T) => { set(value); setPage(0); setPicked(null); };

  const slots = slotsOf(state.finds);
  const q = query.trim().toLowerCase();
  const inDex = slots.filter((s) => (!module || s.module === module) && (!q || `${s.name} ${s.find?.summary ?? ""}`.toLowerCase().includes(q)));
  const visible = (s: Slot) => show === "all" || (show === "found") === Boolean(s.find);
  const shown = inDex.filter((s) => visible(s) && (!rarity || s.rarity === rarity));
  if (sort === "name") shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "rarity") shown.sort((a, b) => Number(Boolean(b.find)) - Number(Boolean(a.find)) || RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity));
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const now = Math.min(page, pages - 1);
  const onPage = shown.slice(now * PER_PAGE, (now + 1) * PER_PAGE);
  const inCase = onPage.find((s) => s.key === picked) ?? onPage[0];
  const { found, total } = completion(state.finds);
  const extras = state.finds.filter((f) => !f.entry).length;

  /** With room for the display case, a slot goes there first. On a phone it opens straight away. */
  function choose(slot: Slot) {
    if (matchMedia("(min-width: 64rem)").matches && inCase?.key !== slot.key) return setPicked(slot.key);
    if (slot.find) router.push(`/dex/${slot.key}`);
    else if (!matchMedia("(min-width: 64rem)").matches) setAsking(slot.entry!);
  }

  return (
    <div className={`min-h-[160svh] lg:min-h-[80svh] ${hold(ready)}`}>
      <div>
        <h1 className="text-4xl sm:text-5xl">My Dex</h1>
        <p className="mt-2 text-lg">{state.finds.length === 1 ? "1 discovery" : `${state.finds.length} discoveries`}, {found} of {total} guide entries filled{extras > 0 && `, ${extras} extra`}</p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search your Dex</span>
          <Search size={20} aria-hidden className="absolute left-3 top-3.5 text-soft" />
          <input type="search" className="field pl-10!" placeholder="Search your Dex" value={query} onChange={(e) => filter(setQuery)(e.target.value)} />
        </label>
        <div className="flex gap-3">
          <label className="flex flex-1 items-center gap-2 font-semibold">Sort
            <select className="field w-auto! flex-1 font-normal" value={sort} onChange={(e) => filter(setSort)(e.target.value as Sort)}>
              <option value="recent">Newest first</option>
              <option value="rarity">Rarest first</option>
              <option value="name">A to Z</option>
            </select>
          </label>
          <button type="button" className="btn px-3.5" aria-pressed={asList} aria-label="Show as a list" title={asList ? "Show as a grid" : "Show as a list"} onClick={() => setAsList(!asList)}>{asList ? <LayoutGrid size={20} aria-hidden /> : <List size={20} aria-hidden />}</button>
        </div>
      </div>

      <div className="book-wrap mt-5 lg:mt-7">
        <div className="tabs" role="group" aria-label="Show">
          {SHOWS.map(([id, label]) => <button key={id} type="button" className="tab" aria-pressed={show === id} onClick={() => filter(setShow)(id)}>{label}</button>)}
        </div>
        <div className="ribbon-holder contents lg:col-start-1 lg:row-start-2 lg:block">
          <div className="ribbons max-lg:hidden" role="group" aria-label="Rarity"><Ribbons slots={inDex.filter(visible)} rarity={rarity} onPick={filter(setRarity)} /></div>
        </div>
        <div className="book lg:col-start-2 lg:row-start-2">
          <div className="leaf">
            <div className="ribbons lg:hidden" role="group" aria-label="Rarity"><Ribbons slots={inDex.filter(visible)} rarity={rarity} onPick={filter(setRarity)} /></div>
            <div role="group" aria-label="Dex" className="mb-4 grid grid-cols-3 gap-2 xl:grid-cols-6">
              {[null, ...MODULE_IDS].map((m) => {
                return <button key={m ?? "all"} type="button" data-module={m ?? undefined} aria-pressed={module === m} onClick={() => filter(setModule)(m)} className="thumb justify-center px-0.5! text-[0.9rem]!">{m ?? "All"}</button>;
              })}
            </div>
            <p role="status" className="sr-only">{shown.length} entries shown</p>
            {onPage.length ? (
              <ul key={`${show}-${module}-${rarity}-${sort}-${now}-${asList}`} className={`fade-in ${asList ? "grid gap-2" : "shelf"}`}>
                {onPage.map((s) => (
                  <li key={s.key} className="min-w-0">
                    <SlotButton slot={s} row={asList} xp={s.find ? xpOf(state.events, s.key) : 0} active={inCase?.key === s.key} onClick={() => choose(s)} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-lg border-2 border-dashed border-edge p-6">
                <p>Nothing matches. Try another word, or show everything.</p>
                <button type="button" className="btn mt-4" onClick={() => { setQuery(""); setModule(null); setRarity(null); setShow("all"); setPage(0); }}>Show everything</button>
              </div>
            )}
            {pages > 1 && (
              <div className="mt-5 flex items-center justify-between gap-3">
                <button type="button" className="btn px-3!" aria-label="Previous page" disabled={!now} onClick={() => { setPage(now - 1); setPicked(null); }}><ChevronLeft size={22} aria-hidden /></button>
                <span className="font-semibold tabular-nums">Page {now + 1} of {pages}</span>
                <button type="button" className="btn px-3!" aria-label="Next page" disabled={now === pages - 1} onClick={() => { setPage(now + 1); setPicked(null); }}><ChevronRight size={22} aria-hidden /></button>
              </div>
            )}
          </div>
          <div className="leaf mt-2 lg:mt-0">
            <div className="flex items-center gap-5">
              <Ring value={found} max={total} label="Guide entries found" className="w-32 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-xl">Collection progress</h2>
                <ul className="mt-2 text-[0.95rem]">
                  {RIBBONS.map((r) => <li key={r} className="flex justify-between gap-4"><span>{rarityName(r)}</span><span className="font-semibold tabular-nums">{state.finds.filter((f) => f.rarity === r).length}</span></li>)}
                </ul>
              </div>
            </div>
            {inCase && (
              <div className="mt-7 max-lg:hidden">
                <h2 className="mb-4 text-center text-2xl">Display case</h2>
                <div className="case">
                  {inCase.find ? <CardImage key={inCase.key} find={inCase.find} live className="case-pic" /> : <div className="case-pic slot-locked overflow-hidden *:h-full *:w-full"><Silhouette entry={inCase.entry!} /></div>}
                </div>
                <div className="mt-4" aria-live="polite">
                  {inCase.find ? (
                    <>
                      <p className="font-display text-2xl font-bold leading-tight wrap-anywhere">{inCase.name}</p>
                      <p className="mt-1 flex items-center gap-1.5 font-semibold text-soft"><Emblem rarity={inCase.rarity} /> {rarityName(inCase.rarity)}, {inCase.module}</p>
                      <p className="mt-3 line-clamp-3">{inCase.find.summary}</p>
                      <Link href={`/dex/${inCase.key}`} className="btn btn-main mt-4">Open the entry</Link>
                    </>
                  ) : <Hint entry={inCase.entry!} />}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <ConfirmButton disabled={!state.finds.length} title="Clear My Dex?" body={`This removes all ${state.finds.length} saved finds from this browser. You can't undo it. Your XP and badges stay.`} confirm="Clear all finds" onConfirm={clearFinds}>
          <Trash2 size={18} aria-hidden /> Clear all
        </ConfirmButton>
      </div>

      {asking && <Dialog label={asking.name} wide={false} onClose={() => setAsking(null)}><div className="pr-8"><Hint entry={asking} /></div></Dialog>}
    </div>
  );
}

function Ribbons({ slots, rarity, onPick }: { slots: Slot[]; rarity: Rarity | null; onPick: (rarity: Rarity | null) => void }) {
  return [null, ...RIBBONS].map((r) => (
    <button key={r ?? "any"} type="button" data-rarity={r ?? "any"} className="ribbon" aria-pressed={rarity === r} onClick={() => onPick(r)}>
      {r ? rarityName(r) : "Any"} <span className="tabular-nums">{slots.filter((s) => !r || s.rarity === r).length}</span>
    </button>
  ));
}

function SlotButton({ slot, row, xp, active, onClick }: { slot: Slot; row: boolean; xp: number; active: boolean; onClick: () => void }) {
  const { find, entry, name, module, rarity } = slot;
  const { icon: Icon } = MODULES[module];
  return (
    <button type="button" data-rarity={rarity} aria-pressed={active} aria-label={find ? `${name}, ${rarityName(rarity)}, ${module}, ${cardNumber(find)}, ${xp} XP` : `${name}, not found yet, ${module}`} onClick={onClick} className={`slot max-lg:border-(--ribbon)! ${row ? "slot-row" : "h-full"} ${find ? "" : "slot-locked"}`}>
      {find && !row && <span className="mb-1 flex w-full justify-between gap-1 px-0.5 font-semibold tabular-nums"><span>{find.demo ? "DEMO" : `#${String(find.no).padStart(3, "0")}`}</span><span>{xp} XP</span></span>}
      {find ? <CardImage find={find} className="slot-pic" /> : <Silhouette entry={entry!} />}
      <span className="min-w-0 flex-1 px-0.5 pt-1.5">
        <span className={`block font-bold leading-tight wrap-anywhere ${row ? "text-lg" : "line-clamp-2 text-[0.95rem]"}`}>{name}</span>
        <span data-module={module} className="mt-1 flex flex-wrap items-center gap-x-2 font-semibold text-soft">
          <span className="flex items-center gap-1 text-(--m)"><Icon size={14} aria-hidden /> {module}</span>
          <span>{find ? rarityName(rarity).replace("Rarity unknown", "Unrated") : "Not found"}</span>
        </span>
      </span>
      {find && row && <span className="shrink-0 pr-2 text-right font-semibold tabular-nums"><span className="block">{xp} XP</span><span className="block text-soft">{find.demo ? "DEMO" : `#${String(find.no).padStart(3, "0")}`}</span></span>}
    </button>
  );
}
