import Link from "next/link";
import { DEMO_IDS } from "@/lib/demos";
import { MODULES } from "@/lib/modules";
import { modelFor } from "@/lib/models";
import { isPremium, RARITIES, type Rarity } from "@/lib/rarity";
import type { Find } from "@/lib/store";
import { Model } from "./model";
import { DemoScene, Night } from "./scenes";

/** DEXVERSE's rarity mark: a cut gem with one facet lit per step. Unknown is only an outline. */
export function Emblem({ rarity, className = "size-4" }: { rarity: Rarity; className?: string }) {
  const lit = RARITIES.indexOf(rarity);
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`}>
      {["M12 1 1 12h11Z", "M12 1v11h11Z", "M1 12l11 11V12Z", "M23 12H12v11Z"].map((d, i) => <path key={d} d={d} fill="currentColor" opacity={i < lit ? 1 : 0.18} />)}
      <path d="M12 1 23 12 12 23 1 12Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray={lit ? undefined : "2.6 2.2"} />
    </svg>
  );
}

export const rarityName = (rarity: Rarity) => (rarity === "unknown" ? "Rarity unknown" : rarity[0].toUpperCase() + rarity.slice(1));
export const cardNumber = (find: Find) => (find.demo ? `DEMO ${String(DEMO_IDS.indexOf(find.demo) + 1).padStart(2, "0")}` : `No. ${String(find.no).padStart(4, "0")}`);
const cardDate = (find: Find) => new Date(find.at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** The picture on a card: the person's own photo, its 3D cartoon, or the icon of its Dex. `live` lets the cartoon be turned. */
export function CardImage({ find, live = false, className = "" }: { find: Find; live?: boolean; className?: string }) {
  const Icon = MODULES[find.module].icon;
  const model = find.model ?? modelFor(find.objectName);
  return (
    <div data-module={find.module} className={`tile relative grid place-items-center overflow-hidden ${className}`}>
      {find.photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- local data URL, nothing to optimise
        <img src={find.photo} alt={`Your photo: ${find.objectName}`} className="absolute inset-0 h-full w-full object-cover" />
      ) : find.demo ? (
        <DemoScene id={find.demo} lead={live ? { title: find.objectName } : undefined} />
      ) : model ? (
        <>
          {isPremium(find.rarity) && <Night />}
          <Model subject={model} lead={live} title={live ? find.objectName : undefined} className={isPremium(find.rarity) ? "demo-model" : "absolute inset-[3%]"} />
        </>
      ) : (
        <Icon strokeWidth={1.75} className="size-[38%]" aria-hidden />
      )}
    </div>
  );
}

/**
 * One collectible card, 5 by 7. Rare and legendary finds get the full-art finish: the picture fills the
 * card. `reveal` plays the short highlight for a card that was just found, `live` lets its model be turned, and
 * `building` shows that the model is on its way.
 */
export function DexCard({ find, reveal = false, live = false, building = false }: { find: Find; reveal?: boolean; live?: boolean; building?: boolean }) {
  const { icon: Icon } = MODULES[find.module];
  const premium = isPremium(find.rarity);
  return (
    <div data-module={find.module} data-rarity={find.rarity} className={`dexcard ${reveal ? "is-new" : ""}`}>
      <div className={`face ${premium ? "face-art" : ""}`}>
        {premium && <CardImage find={find} live={live} className={`absolute! inset-0 ${building ? "building" : ""}`} />}
        <div className="face-top">
          {premium
            ? <span className="badge"><Emblem rarity={find.rarity} className="size-[1.1em]" /> {find.rarity.toUpperCase()}</span>
            : <span className="face-dex"><Icon className="size-[1.2em]" aria-hidden /> {find.module}</span>}
          <span className="tabular-nums">{cardNumber(find)}</span>
        </div>
        {!premium && <CardImage find={find} live={live} className={`face-image ${building ? "building" : ""}`} />}
        <div className="face-text">
          <p className="face-name">{find.objectName}</p>
          <p className="face-note">{premium ? <><strong>Why it&apos;s rare: </strong>{find.rarityReason}</> : find.summary}</p>
          <div className="face-foot">
            {premium
              ? <span className="face-dex"><Icon className="size-[1.2em]" aria-hidden /> {find.module}</span>
              : <span className="face-dex text-soft"><Emblem rarity={find.rarity} className="size-[1.1em]" /> {rarityName(find.rarity)}</span>}
            <span className="face-date">{cardDate(find)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A card in a collection. It lifts on hover and opens its page. */
export function CardLink({ find, className = "" }: { find: Find; className?: string }) {
  return (
    <Link href={`/dex/${find.id}`} aria-label={`${find.objectName}, ${rarityName(find.rarity)}, ${find.module}, ${cardNumber(find)}`} className={`card-link block ${className}`}>
      <DexCard find={find} />
    </Link>
  );
}
