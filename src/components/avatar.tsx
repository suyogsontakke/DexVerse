import type { ModelId } from "@/lib/models";
import { modelModule } from "@/lib/modules";

/** One of the app's own cartoons on the colour of its Dex. */
export function Avatar({ id, className = "" }: { id: ModelId; className?: string }) {
  return (
    <span data-module={modelModule(id)} className={`tile block shrink-0 overflow-hidden rounded-lg ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small local picture */}
      <img src={`/models/${id}.webp`} alt="" className="h-full w-full object-contain" />
    </span>
  );
}
