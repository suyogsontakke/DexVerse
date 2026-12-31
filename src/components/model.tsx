"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { Order, Subject } from "@/lib/stage";
import { goLive, leaveStage, takePicture } from "@/lib/studio";

const TURN = Math.PI * 2;

type Props = {
  subject: Subject;
  /** Leave out when nearby text already names the object. */
  title?: string;
  className?: string;
  /** The one model on a page that moves: turns by drag or arrow keys, and follows the mouse. */
  lead?: boolean;
};

/** A 3D cartoon. Without WebGL, the hand-made ones fall back to a still picture. */
export function Model({ lead, ...props }: Props) {
  return lead ? <LiveModel {...props} /> : <SmallModel {...props} />;
}

const shadeOf = (el: HTMLElement) => getComputedStyle(el).getPropertyValue("--shade").trim();
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function Still({ subject, className }: { subject: Subject; className: string }) {
  if (typeof subject !== "string") return null;
  // eslint-disable-next-line @next/next/no-img-element -- a small local picture that is swapped for the canvas
  return <img src={`/models/${subject}.webp`} alt="" draggable={false} className={`absolute inset-0 h-full w-full object-contain ${className}`} />;
}

/** A still picture. CSS gives it a bounce when it first shows, and a mouse makes it turn once. */
function SmallModel({ subject, title, className = "" }: Omit<Props, "lead">) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const box = host.current!;
    const target = canvas.current!;
    const shade = shadeOf(box);
    let raf = 0;
    let gone = false;
    let turnedAt = 0;

    let busy = false;

    async function draw(yaw: number) {
      if (busy) return;
      busy = true;
      try {
        const scale = Math.min(devicePixelRatio, 2);
        const [width, height] = [Math.round(box.clientWidth * scale), Math.round(box.clientHeight * scale)];
        const bitmap = width && height ? await takePicture({ subject, width, height, yaw, shade }) : null;
        if (!bitmap || gone) return bitmap?.close();
        if (target.width !== width) target.width = width;
        if (target.height !== height) target.height = height;
        const ctx = target.getContext("2d")!;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        setDrawn(true);
      } catch {
        // No WebGL or no connection: the still picture stays.
      } finally {
        busy = false;
      }
    }

    const view = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      view.disconnect();
      setSeen(true);
    }, { threshold: 0.15 });
    // Drawn a little before it scrolls into view, so it never shows up empty.
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      void draw(0);
    }, { rootMargin: "500px" });
    view.observe(box);
    if (typeof subject !== "string") near.observe(box);

    const card = box.closest<HTMLElement>("a, [data-stage]") ?? box;
    const spin = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || raf || reduced()) return;
      turnedAt = 0;
      const tick = (time: number) => {
        turnedAt ||= time;
        const t = Math.min(1, (time - turnedAt) / 1100);
        // The last frame is the resting view, so it must not be skipped while an earlier one is still on its way.
        const late = t === 1 && busy;
        void draw(easeInOut(t) * TURN);
        raf = (t < 1 || late) && !gone ? requestAnimationFrame(tick) : 0;
      };
      raf = requestAnimationFrame(tick);
    };
    card.addEventListener("pointerenter", spin);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      view.disconnect();
      near.disconnect();
      card.removeEventListener("pointerenter", spin);
    };
  }, [subject]);

  return (
    <div ref={host} {...(title ? { role: "img", "aria-label": title } : {})} className={`toy ${seen ? "toy-seen" : ""} ${className}`}>
      <Still subject={subject} className={drawn ? "opacity-0" : ""} />
      <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
    </div>
  );
}

function LiveModel({ subject, title, className = "" }: Omit<Props, "lead">) {
  const host = useRef<HTMLDivElement>(null);
  const send = useRef<((order: Order) => void) | null>(null);
  const drag = useRef<{ x: number; at: number; speed: number } | null>(null);
  const degrees = useRef(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const box = host.current!;
    const touch = matchMedia("(hover: none)").matches;
    const measure = () => {
      const scale = Math.min(devicePixelRatio, touch ? 1.5 : 2);
      return { width: Math.round(box.clientWidth * scale), height: Math.round(box.clientHeight * scale) };
    };
    let gone = false;
    const size = new ResizeObserver(() => send.current?.({ type: "size", ...measure() }));
    const view = new IntersectionObserver(([entry]) => send.current?.({ type: "visible", visible: entry.isIntersecting }));
    goLive(box, { subject, ...measure(), shade: shadeOf(box), still: reduced() }, () => gone).then((post) => {
      if (!post) return;
      send.current = post;
      setReady(true);
      size.observe(box);
      view.observe(box);
    }, () => { /* No WebGL or no connection: the still picture stays. */ });

    const greet = () => send.current?.({ type: "hop" });
    const follow = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || drag.current || reduced()) return;
      const area = box.getBoundingClientRect();
      const bound = (n: number) => Math.max(-1, Math.min(1, n));
      send.current?.({ type: "glance", yaw: bound(((e.clientX - area.left) / area.width) * 2 - 1) * 0.55, pitch: bound(((e.clientY - area.top) / area.height) * 2 - 1) * 0.14 });
    };
    const rest = () => send.current?.({ type: "glance", yaw: 0, pitch: 0 });
    box.addEventListener("pointerenter", greet);
    if (!touch) {
      window.addEventListener("pointermove", follow, { passive: true });
      document.documentElement.addEventListener("pointerleave", rest);
    }
    return () => {
      gone = true;
      send.current = null;
      setReady(false);
      size.disconnect();
      view.disconnect();
      box.removeEventListener("pointerenter", greet);
      window.removeEventListener("pointermove", follow);
      document.documentElement.removeEventListener("pointerleave", rest);
      leaveStage(box).catch(() => {});
    };
  }, [subject]);

  /** Writes the angle straight to the page: a React update on every finger movement would cost frames. */
  function turn(by: number, held = false) {
    send.current?.({ type: "turn", yaw: (by * Math.PI) / 180, held });
    degrees.current = (((degrees.current + by) % 360) + 360) % 360;
    const angle = String(Math.round(degrees.current) % 360);
    host.current?.setAttribute("aria-valuenow", angle);
    host.current?.setAttribute("aria-valuetext", `${angle} degrees`);
  }

  function release() {
    const from = drag.current;
    drag.current = null;
    // Lets go with a little momentum, unless the finger had already stopped.
    if (from) turn(performance.now() - from.at < 80 ? from.speed * 110 : 0);
  }

  const controls = ready ? {
    role: "slider",
    tabIndex: 0,
    "aria-label": `Turn the ${title}`,
    "aria-valuemin": 0,
    "aria-valuemax": 359,
    "aria-valuenow": 0,
    "aria-valuetext": "0 degrees",
    onKeyDown(e: KeyboardEvent) {
      const by = { ArrowRight: 20, ArrowUp: 20, ArrowLeft: -20, ArrowDown: -20 }[e.key];
      if (!by) return;
      e.preventDefault();
      turn(by);
    },
    onPointerDown(e: ReactPointerEvent) { drag.current = { x: e.clientX, at: performance.now(), speed: 0 }; e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove(e: ReactPointerEvent) {
      const from = drag.current;
      if (!from) return;
      const by = (e.clientX - from.x) * 0.6;
      const at = performance.now();
      drag.current = { x: e.clientX, at, speed: from.speed * 0.6 + (by / Math.max(1, at - from.at)) * 0.4 };
      turn(by, true);
    },
    onPointerUp: release,
    onPointerCancel: release,
  } : title ? { role: "img", "aria-label": title } : {};

  return (
    <div ref={host} {...controls} className={`touch-pan-y cursor-grab select-none active:cursor-grabbing ${className}`}>
      <Still subject={subject} className={`scale-86 ${ready ? "opacity-0" : ""}`} />
    </div>
  );
}
