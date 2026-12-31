import type { Metadata } from "next";
import { Entry } from "@/components/entry";

export const metadata: Metadata = { title: "Discovery", description: "One discovery from a personal Dex, with its facts, materials and uses." };

export default async function EntryPage({ params }: PageProps<"/dex/[id]">) {
  return <Entry id={(await params).id} />;
}
