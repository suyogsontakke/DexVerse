"use client";

import { clearFinds, resetProgress, setPrefs, useDex } from "@/lib/store";
import { hold } from "./progress";
import { ConfirmButton } from "./ui";

export function Settings() {
  const { state, ready } = useDex();
  const options = [
    { key: "keepPhotos", label: "Put photos on my cards", help: "Ticks the photo box for you when you save. Photos stay in this browser." },
  ] as const;
  return (
    <div className={`halves ${hold(ready)}`}>
      <section>
      <h2 className="text-3xl">Scan preferences</h2>
      <div className="mt-4 border-b border-rule">
        {options.map((o) => (
          <label key={o.key} className="flex items-start gap-4 border-t border-rule py-4">
            <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-accent" checked={state.prefs[o.key]} onChange={(e) => setPrefs({ [o.key]: e.target.checked })} aria-describedby={`${o.key}-help`} />
            <span><span className="font-semibold">{o.label}</span><span id={`${o.key}-help`} className="block text-soft">{o.help}</span></span>
          </label>
        ))}
      </div>
      </section>
      <section>
      <h2 className="text-3xl">Your data</h2>
      <p className="mt-2">{state.finds.length} saved {state.finds.length === 1 ? "find" : "finds"} on this device.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <ConfirmButton disabled={!state.finds.length} title="Clear saved finds?" body="This deletes every saved find from this browser. You can't undo it. Your XP and badges stay." confirm="Clear all finds" onConfirm={clearFinds}>Clear saved finds</ConfirmButton>
        <ConfirmButton disabled={!state.events.length} title="Reset your progress?" body="XP, missions, badges and ratings go back to zero. Your saved finds stay." confirm="Reset progress" onConfirm={resetProgress}>Reset progress</ConfirmButton>
      </div>
      </section>
    </div>
  );
}
