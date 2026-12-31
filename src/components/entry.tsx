"use client";

import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { removeFind, useDex } from "@/lib/store";
import { hold } from "./progress";
import { Result } from "./result";
import { ConfirmButton } from "./ui";

/** The page of one saved find. It only exists in the browser that saved it. */
export function Entry({ id }: { id: string }) {
  const { state, ready } = useDex();
  const router = useRouter();
  const find = state.finds.find((f) => f.id === id);

  if (!ready) return <p className={`min-h-[200svh] ${hold(ready)}`}>Opening the entry…</p>;
  if (!find) {
    return (
      <div className="min-h-[60svh]">
        <h1 className="text-4xl sm:text-5xl">This discovery isn&apos;t here</h1>
        <p className="mt-3 max-w-[46ch] text-lg text-soft">It was removed, or it was saved in another browser. Discoveries stay on the device that made them.</p>
        <Link href="/dex" className="btn btn-main mt-7">Open My Dex</Link>
      </div>
    );
  }
  return (
    <>
      <Link href="/dex" className="text-link mb-4 gap-2"><ArrowLeft size={20} aria-hidden /> My Dex</Link>
      <Result find={find}>
        <ConfirmButton title="Remove this find?" body={`“${find.objectName}” will be deleted from this browser.`} confirm="Remove find" onConfirm={() => { router.replace("/dex"); removeFind(find.id); }}>
          <Trash2 size={18} aria-hidden /> Remove
        </ConfirmButton>
      </Result>
    </>
  );
}
