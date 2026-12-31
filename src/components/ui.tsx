"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MODULES } from "@/lib/modules";
import type { ModuleId } from "@/lib/scan-schema";
import type { ToastDetail } from "@/lib/toast";

export function ModuleTag({ id }: { id: ModuleId }) {
  const Icon = MODULES[id].icon;
  return (
    <span data-module={id} className={`inline-flex items-center gap-1.5 rounded-md bg-(--m) px-2.5 py-1 text-[0.95rem] font-semibold text-paper `}>
      <Icon size={17} aria-hidden /> {id}
    </span>
  );
}

export function ScaleBar({ value, max, label, className = "" }: { value: number; max: number; label: string; className?: string }) {
  const now = Math.min(value, max);
  return (
    <div className={`scale ${className}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={now}>
      {now > 0 && <span style={{ transform: `translateX(${(now / max) * 100 - 100}%)` }} />}
    </div>
  );
}

export function Dialog({ onClose, label, children, wide = true }: { onClose: () => void; label: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  /** Plays the short exit transition, then lets the owner unmount us. */
  function dismiss() {
    const dialog = ref.current;
    if (!dialog || dialog.dataset.closing) return;
    dialog.dataset.closing = "true";
    setTimeout(onClose, 150);
  }
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog?.open) dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className="panel card"
      style={wide ? undefined : { width: "min(28rem, calc(100vw - 1.25rem))" }}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => e.target === ref.current && dismiss()}
    >
      <div className={`relative p-5 sm:p-8 ${wide ? "pt-14 sm:pt-14" : ""}`}>
        <button type="button" onClick={dismiss} aria-label="Close" className="absolute right-2 top-2 z-10 grid size-11 place-items-center rounded-full bg-card hover:bg-lift">
          <X aria-hidden />
        </button>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmButton({ children, title, body, confirm, onConfirm, className = "btn", disabled }: {
  children: ReactNode; title: string; body: string; confirm: string; onConfirm: () => void; className?: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => setOpen(true)}>{children}</button>
      {open && (
        <Dialog label={title} wide={false} onClose={() => setOpen(false)}>
          <h2 className="pr-10 text-2xl">{title}</h2>
          <p className={`mt-3 ${body.startsWith("“") ? "hang-quote" : ""}`}>{body}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn btn-alarm" onClick={() => { setOpen(false); onConfirm(); }}>{confirm}</button>
            <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

/** "+15 XP" counts up. Other news, such as a badge, pops in. */
function News({ text }: { text: string }) {
  const xp = /^\+(\d+) XP$/.exec(text)?.[1];
  if (!xp) return <span className="news font-bold text-[#ffc857]">{text}</span>;
  return (
    <span className="news font-bold text-[#ffc857]">
      <span className="sr-only">{text}</span>
      <span aria-hidden>+<span className="count-up" style={{ "--n": xp } as CSSProperties} /> XP</span>
    </span>
  );
}

export function Toaster() {
  const [note, setNote] = useState<(ToastDetail & { id: number }) | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => {
      const detail = (e as CustomEvent<ToastDetail>).detail;
      setNote({ ...detail, id: Date.now() });
      clearTimeout(timer);
      timer = setTimeout(() => setNote(null), detail.kind === "error" ? 9000 : 5000);
    };
    window.addEventListener("dex-toast", show);
    return () => { window.removeEventListener("dex-toast", show); clearTimeout(timer); };
  }, []);
  // The popover sits in the top layer, so messages stay visible over an open dialog.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (note) el.showPopover();
  }, [note]);
  return (
    <div ref={box} popover="manual" role="status" aria-live="polite" className="fixed inset-x-0 bottom-24 top-auto mx-auto w-fit max-w-[calc(100vw-2rem)] bg-transparent lg:bottom-8">
      {note && (
        <div key={note.id} className={`flex max-w-lg flex-wrap items-center gap-x-4 gap-y-1 rounded-xl toast px-5 py-3 ${note.kind === "error" ? "toast-error bg-alarm text-cream" : "bg-ink text-paper"}`}>
          <span className="font-semibold">{note.message}</span>
          {note.news.map((n) => <News key={n} text={n} />)}
        </div>
      )}
    </div>
  );
}

/** The strip above a device's screen, with its status lights. */
export function DeviceTop({ children, busy = false }: { children: ReactNode; busy?: boolean }) {
  return (
    <div className="device-top">
      <span aria-hidden className={`led ${busy ? "led-busy" : ""}`} style={{ "--led": "#ffc857" } as CSSProperties} />
      <span aria-hidden className="led" style={{ "--led": "#b9d5a1" } as CSSProperties} />
      <span className="ml-auto">{children}</span>
    </div>
  );
}

/** Speaker slots. Decoration only. */
export const Slots = () => <span aria-hidden className="slots max-sm:hidden"><i /><i /><i /><i /></span>;

/** Progress as a ring of twenty segments. */
export function Ring({ value, max, label, className = "" }: { value: number; max: number; label: string; className?: string }) {
  const percent = Math.round((value / max) * 100);
  // One segment lights up with the first find, so progress is never invisible.
  const lit = value ? Math.max(1, Math.floor((value / max) * 20)) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className={`relative grid aspect-square place-items-center ${className}`}>
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90">
        {Array.from({ length: 20 }, (_, i) => <circle key={i} cx="50" cy="50" r="42" fill="none" pathLength="100" strokeWidth="12" strokeDasharray="3.9 96.1" strokeDashoffset={-i * 5} className={i < lit ? "stroke-(--ring,var(--color-device))" : "stroke-lift"} />)}
      </svg>
      <p className="text-center leading-tight"><span className="block font-display text-3xl font-bold">{percent}%</span><span className="tabular-nums">{value} of {max}</span></p>
    </div>
  );
}
