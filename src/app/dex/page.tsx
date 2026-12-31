import type { Metadata } from "next";
import { Suspense } from "react";
import { Collection } from "@/components/collection";

export const metadata: Metadata = { title: "My Dex", description: "Every find you have saved, as a card you can search, filter and sort." };

export default function DexPage() {
  return <Suspense fallback={<p className="min-h-[160svh]">Opening your journal…</p>}><Collection /></Suspense>;
}
