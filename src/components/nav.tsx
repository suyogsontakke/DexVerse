"use client";

import { BookOpen, Camera, Flag, House, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { levelOf, totalXp } from "@/lib/progress";
import { useDex } from "@/lib/store";
import { Avatar } from "./avatar";
import { hold } from "./progress";

const LINKS = [
  { href: "/", label: "Home", icon: House, place: "order-1" },
  { href: "/scan", label: "Scan", icon: Camera, place: "order-3 lg:order-2" },
  { href: "/dex", label: "My Dex", icon: BookOpen, place: "order-2 lg:order-3" },
  { href: "/missions", label: "Missions", icon: Flag, place: "order-4" },
  { href: "/profile", label: "Profile", icon: UserRound, place: "order-5" },
];

/** Avatar, level and XP in the header. Opens the profile. */
function Player() {
  const { state, ready } = useDex();
  const { level, into, size } = levelOf(totalXp(state.events));
  return (
    <Link href="/profile" aria-label={`Level ${level}, ${into} of ${size} XP. Open your profile`} className={`flex min-h-11 items-center gap-2.5 ${hold(ready)}`}>
      <span className="grid w-16 gap-1 min-[22.5rem]:w-24 text-right text-[0.9rem] font-bold leading-none">
        <span>Level {level}</span>
        <span aria-hidden className="h-2 overflow-hidden rounded-sm bg-[#6d141b]"><span className="block h-full origin-left bg-gold" style={{ transform: `scaleX(${into / size})` }} /></span>
      </span>
      <Avatar id={state.profile.avatar} className="size-10 border-2 border-[#6d141b]" />
    </Link>
  );
}

export function Nav() {
  const path = usePathname();
  return (
    <header className="z-20 border-b-4 border-deep bg-device text-white [--color-accent:var(--color-cream)] lg:sticky lg:top-0">
      <div className="mx-auto flex min-h-15 max-w-7xl items-center justify-between gap-3 px-5 lg:gap-6 lg:min-h-18 lg:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 font-display text-[1.45rem] font-bold leading-none">
          <span aria-hidden className="grid size-7 place-items-center rounded-md border-2 border-[#6d141b] bg-lcd"><span className="size-2 bg-lcd-ink" /></span> DEXVERSE
        </Link>
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t-3 border-ink bg-paper pb-[env(safe-area-inset-bottom)] text-ink [--color-accent:var(--color-deep)] lg:static lg:ml-auto lg:border-0 lg:bg-transparent lg:pb-0 lg:text-white lg:[--color-accent:var(--color-cream)]">
          <ul className="grid grid-cols-5 lg:flex lg:gap-8">
            {LINKS.map(({ href, label, icon: Icon, place }) => {
              const here = href === "/" ? path === href : path.startsWith(href);
              const scan = href === "/scan";
              return (
                <li key={href} className={place}>
                  <Link href={href} onNavigate={() => { if (here && scan) window.dispatchEvent(new Event("dex-new-scan")); }} aria-current={here ? "page" : undefined} className={`nav-link flex min-h-17 flex-col items-center justify-end gap-1 pb-2 text-[0.8rem] font-bold lg:min-h-11 lg:justify-center lg:pb-0 lg:text-base lg:text-white ${here ? "text-deep" : "text-soft"}`}>
                    {scan
                      ? <span className={`grid place-items-center rounded-full bg-device text-white lg:hidden ${here ? "size-8" : "-mt-7 size-14 border-3 border-ink"}`}><Icon size={here ? 19 : 26} aria-hidden /></span>
                      : <Icon size={22} aria-hidden className="lg:hidden" />}
                    <span className="nav-word">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Player />
      </div>
    </header>
  );
}
