"use client";

import type { Order, Reply, Subject } from "./stage";

type Studio = { post: (order: Order, transfer?: Transferable[]) => void; canvas: HTMLCanvasElement };

const pictures = new Map<number, (bitmap: ImageBitmap | null) => void>();
const shown = new Map<number, () => void>();
let ids = 0;
let studio: Promise<Studio> | undefined;

function receive(message: Reply) {
  if (message.type === "picture") {
    pictures.get(message.id)?.(message.bitmap);
    pictures.delete(message.id);
  } else {
    shown.get(message.id)?.();
    shown.delete(message.id);
  }
}

function newCanvas() {
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 h-full w-full";
  canvas.setAttribute("aria-hidden", "true");
  return canvas;
}

function startWorker() {
  return new Promise<Studio>((resolve, reject) => {
    if (!("transferControlToOffscreen" in HTMLCanvasElement.prototype)) return reject();
    const worker = new Worker(new URL("./stage.worker.ts", import.meta.url), { type: "module" });
    const quit = () => { worker.terminate(); reject(); };
    worker.onerror = quit;
    worker.onmessage = ({ data }: MessageEvent<{ able: boolean }>) => {
      if (!data.able) return quit();
      worker.onerror = null;
      worker.onmessage = (e: MessageEvent<Reply>) => receive(e.data);
      const canvas = newCanvas();
      const offscreen = canvas.transferControlToOffscreen();
      worker.postMessage({ type: "stage", canvas: offscreen } satisfies Order, [offscreen]);
      resolve({ canvas, post: (order, transfer = []) => worker.postMessage(order, transfer) });
    };
  });
}

/** For browsers without 3D in workers. Rejects without WebGL. */
async function startHere(): Promise<Studio> {
  const { openStudio } = await import("./stage");
  const post = openStudio(receive, () => document.createElement("canvas"));
  const canvas = newCanvas();
  post({ type: "stage", canvas });
  return { canvas, post };
}

/** One studio and one moving canvas for the whole visit: starting 3D again for every model is what freezes a phone. */
const open = () => (studio ??= startWorker().catch(startHere));

export async function takePicture(order: { subject: Subject; width: number; height: number; yaw: number; shade: string }) {
  const { post } = await open();
  const id = ++ids;
  return new Promise<ImageBitmap | null>((resolve) => {
    pictures.set(id, resolve);
    post({ type: "picture", id, ...order });
  });
}

/** Puts the moving canvas in `box` and resolves once the model is on screen. The last one to ask gets the canvas. */
export async function goLive(box: HTMLElement, order: { subject: Subject; width: number; height: number; shade: string; still: boolean }, isGone: () => boolean) {
  const { post, canvas } = await open();
  if (isGone()) return null;
  canvas.style.opacity = "0";
  box.append(canvas);
  const id = ++ids;
  await new Promise<void>((resolve) => {
    shown.set(id, resolve);
    post({ type: "show", id, ...order });
  });
  if (isGone()) return null;
  canvas.style.opacity = "1";
  return post;
}

export async function leaveStage(box: HTMLElement) {
  const { post, canvas } = await open();
  if (canvas.parentElement !== box) return;
  post({ type: "visible", visible: false });
  canvas.remove();
}
