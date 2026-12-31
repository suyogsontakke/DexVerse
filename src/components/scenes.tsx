import { useId } from "react";
import type { DemoId } from "@/lib/demos";
import { Model } from "./model";

/** The night sky behind the rare demo card, 500 by 700. */
export function Night() {
  const glow = useId();
  return (
  <svg viewBox="0 0 500 700" preserveAspectRatio="xMidYMid slice" aria-hidden className="absolute inset-0 h-full w-full">
    <path d="M0 0h500v700H0Z" fill="#2a0d12" />
    <radialGradient id={glow} gradientUnits="userSpaceOnUse" cx="250" cy="300" r="380">
      <stop stopColor="#ef6a55" />
      <stop offset=".22" stopColor="#d92f35" />
      <stop offset=".45" stopColor="#a91f28" />
      <stop offset=".7" stopColor="#6d141b" />
      <stop offset="1" stopColor="#2a0d12" />
    </radialGradient>
    <path d="M0 0h500v700H0Z" fill={`url(#${glow})`} />
    <path d="M500 96 330 236l14 14 156-104Z" fill="#ffe7ad" opacity=".5" />
    <path d="M500 110 334 240l6 6 160-116Z" fill="#ffc857" />
    <path d="m92 60-46 60 6 4ZM170 26l-30 40 5 3ZM446 236l-30 42 5 3Z" fill="#ffdf94" />
    <path d="m72 214 4 10 10 4-10 4-4 10-4-10-10-4 10-4ZM392 96l3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM206 70l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#fff8e8" />
    <path d="M0 418c60-44 92-20 136-42 40-20 58-6 92 6 40 14 70-24 118-10 58 16 96-26 154 4v324H0Z" fill="#561018" />
    <path d="M0 470c84-40 134 4 214-12 92-18 164-40 286 6v236H0Z" fill="#3d0c13" />
  </svg>
  );
}

/** A demo's cartoon on its background. Fills the nearest positioned parent. */
export function DemoScene({ id, lead }: { id: DemoId; lead?: { title: string } }) {
  return (
    <>
      {id === "moldavite" && <Night />}
      <Model subject={id} lead={Boolean(lead)} title={lead?.title} className={`demo-model ${id === "moldavite" ? "[--shade:#2a0d12]" : ""}`} />
    </>
  );
}
