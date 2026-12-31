"use client";

import { Camera as CameraIcon, RotateCcw, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { checkFile, IMAGE_TYPES, shrink, toBlob } from "@/lib/image";
import { DEMO_IDS, DEMOS, type DemoId } from "@/lib/demos";
import { readRating } from "@/lib/rarity";
import type { ScanResult } from "@/lib/scan-schema";
import { nextNumber, record, type Find } from "@/lib/store";
import { Camera, Handheld } from "./camera";
import { Emblem, rarityName } from "./dex-card";
import { Result } from "./result";
import { DemoScene } from "./scenes";
import { Slots } from "./ui";

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** The Scan menu link points here even when this page is already open, so it asks for a fresh start instead. */
export function Scanner() {
  const [round, setRound] = useState(0);
  useEffect(() => {
    const restart = () => setRound((n) => n + 1);
    window.addEventListener("dex-new-scan", restart);
    return () => window.removeEventListener("dex-new-scan", restart);
  }, []);
  return <ScanSession key={round} />;
}

function ScanSession() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const [demo, setDemo] = useState<DemoId | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [find, setFind] = useState<Find | null>(null);
  const request = useRef<AbortController | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Asked again whenever the tab comes back, so an open page never keeps an outdated answer.
    const check = () => {
      if (document.hidden) return;
      fetch("/api/scan", { cache: "no-store" }).then((r) => r.json()).then((d) => setConfigured(Boolean(d.configured))).catch(() => setConfigured(null));
    };
    check();
    document.addEventListener("visibilitychange", check);
    return () => { document.removeEventListener("visibilitychange", check); request.current?.abort(); };
  }, []);

  const findId = find?.id;
  useEffect(() => {
    if (!findId) return;
    top.current?.querySelector<HTMLElement>("[data-result-heading]")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [findId]);

  async function analyze(picture: string) {
    request.current?.abort();
    const control = new AbortController();
    request.current = control;
    setError("");
    setScanning(true);
    try {
      const body = new FormData();
      body.append("image", await toBlob(picture), "scan.jpg");
      const response = await fetch("/api/scan", { method: "POST", body, signal: control.signal });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(data?.error?.message ?? "The scan service had a problem. Try again in a moment.");
      if (control.signal.aborted) return;
      const next: Find = { ...(data as ScanResult), ...readRating(data), id: newId(), no: nextNumber(), at: new Date().toISOString(), photo: picture };
      setFind(next);
      if (!next.needsRescan) record("scan", next, `Found: ${next.objectName}`);
    } catch (e) {
      if (control.signal.aborted) return;
      setError(e instanceof TypeError ? "Couldn't reach the app's server. Check your connection and try again." : (e as Error).message);
    } finally {
      if (request.current === control) {
        request.current = null;
        setScanning(false);
      }
    }
  }

  /** Same steps as a real scan, but the answer is fixed and nothing leaves the browser. */
  async function runDemo(id: DemoId) {
    request.current?.abort();
    const control = new AbortController();
    request.current = control;
    setError("");
    setCamera(false);
    setPhoto(null);
    setDemo(id);
    setScanning(true);
    window.scrollTo({ top: 0 });
    await new Promise((resolve) => setTimeout(resolve, 1100));
    if (control.signal.aborted) return;
    request.current = null;
    setScanning(false);
    // A fixed id, so a demo can be replayed but only pays XP once.
    const next: Find = { ...DEMOS[id], id: `demo-${id}`, no: 0, demo: id, at: new Date().toISOString() };
    setFind(next);
    record("scan", next, `Demo result: ${next.objectName}`);
  }

  async function loadPicture(source: Blob) {
    setError("");
    setCamera(false);
    let picture: string;
    try {
      picture = await shrink(source, 1280);
    } catch {
      return setError("That image couldn't be opened. It may be damaged. Try another one.");
    }
    setDemo(null);
    setPhoto(picture);
    await analyze(picture);
  }

  function pickFile(file: File | undefined) {
    // Pasting works anywhere on the page, so it must not replace a result that is on screen.
    if (!file || scanning || find) return;
    const problem = checkFile(file);
    if (problem) setError(problem);
    else void loadPicture(file);
  }

  const paste = useRef(pickFile);
  useEffect(() => { paste.current = pickFile; });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => paste.current(e.clipboardData?.files[0]);
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  function restart() {
    request.current?.abort();
    request.current = null;
    setScanning(false);
    setFind(null);
    setDemo(null);
    setPhoto(null);
    setError("");
  }

  if (find) {
    return (
      <div ref={top} className="reveal">
        <p className="pixel mb-4 text-xl text-accent">{find.needsRescan ? "Signal too weak" : "New discovery"}</p>
        <Result key={find.id} find={find} fresh again={<button type="button" className={`btn ${find.needsRescan ? "btn-main" : ""}`} onClick={restart}><RotateCcw size={20} aria-hidden /> SCAN ANOTHER</button>} />
      </div>
    );
  }

  const openCamera = () => { setError(""); setDemo(null); setPhoto(null); setCamera(true); };
  const openFiles = () => fileInput.current?.click();

  return (
    <>
      <div>
        <h1 className="text-[1.75rem] sm:text-5xl">What have you found?</h1>
        <p className="mt-2 hidden text-lg text-soft sm:block">Fill the frame with one object, in good light. Scanning starts by itself.</p>
      </div>
      <div className="halves mt-4 items-start sm:mt-8">
      <div className="min-w-0">
        {error && <p role="alert" className="mb-4 rounded-lg border-2 border-alarm bg-card px-4 py-3"><strong>That didn&apos;t work. </strong>{error}</p>}

        {camera ? (
          <Camera onPhoto={(blob) => void loadPicture(blob)} onClose={() => setCamera(false)} onProblem={(m) => { setError(m); setCamera(false); }} />
        ) : photo || demo ? (
          <Handheld label={scanning ? "Scanning" : "Ready"} busy={scanning} deck={scanning ? <>
            <button type="button" className="btn justify-self-start" onClick={restart}>Cancel</button>
            <button type="button" aria-label="Take photo" className="shutter" disabled><CameraIcon size={32} aria-hidden /></button>
            <span className="justify-self-end"><Slots /></span>
          </> : <>
            <button type="button" className="btn justify-self-start" onClick={openFiles}><Upload size={20} aria-hidden /> Upload</button>
            <button type="button" aria-label="Open camera" className="shutter" onClick={openCamera}><CameraIcon size={32} aria-hidden /></button>
            <button type="button" className="btn justify-self-end" onClick={() => photo && void analyze(photo)}><RotateCcw size={20} aria-hidden /> Retry</button>
          </>}>
            <div data-module={demo ? DEMOS[demo].module : undefined} className={`viewfinder frame frame-photo place-items-center ${demo && demo !== "moldavite" ? "tile" : "text-cream"}`}>
              {demo && <DemoScene id={demo} />}
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
              {photo && <img src={photo} alt="The photo you chose" className="absolute inset-0 h-full w-full object-contain" />}
              {scanning && <span className="sweep" />}
            </div>
            <p role="status" className="lcd m-1 rounded-md! px-4 py-2.5 text-center text-lg"><span className="pixel">{scanning ? "Working out what this is…" : "No answer yet"}</span></p>
          </Handheld>
        ) : (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files[0]); }}
          >
            <Handheld label="Ready" deck={<>
              <button type="button" className="btn justify-self-start" onClick={openFiles}><Upload size={20} aria-hidden /> Upload</button>
              <button type="button" aria-label="Open camera" className="shutter" onClick={openCamera}><CameraIcon size={32} aria-hidden /></button>
              <span className="justify-self-end"><Slots /></span>
            </>}>
              <div className="viewfinder frame lcd place-content-center justify-items-center rounded-none! border-0! px-8 text-center">
                <p className="pixel text-2xl min-[22.5rem]:text-3xl">{dragging ? "Drop it here" : "Point at one thing"}</p>
                <p className="mt-3 max-w-[30ch]">Press the round button for the camera, or upload a photo.</p>
                <p className="mt-3 max-w-[34ch] text-[0.95rem] max-[22.49rem]:hidden"><span className="hidden md:inline">You can also drop or paste an image. </span>JPG, PNG or WebP, up to 12 MB.</p>
              </div>
            </Handheld>
          </div>
        )}
        <input ref={fileInput} type="file" accept={IMAGE_TYPES.join()} className="hidden" aria-hidden tabIndex={-1} onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ""; }} />
        {configured === false && (
          <p className="mt-4 rounded-xl border border-accent bg-lift px-4 py-3">
            <strong>Live scanning isn&apos;t set up yet.</strong> Add <code>GEMINI_API_KEY</code> and <code>GEMINI_MODEL</code> to <code>.env.local</code>, then restart the app. The demo scans work without a key.
          </p>
        )}
        </div>

        <section id="demo" className="scroll-mt-24">
          <h2 className="text-2xl">Try a demo scan</h2>
          <p className="mt-2 text-soft">No photo or API key needed. The result is always the same.</p>
          <div className="mt-5 grid gap-3">
            {DEMO_IDS.map((id) => (
              <button key={id} type="button" data-module={DEMOS[id].module} disabled={scanning} onClick={() => void runDemo(id)} className="demo-pick">
                {/* eslint-disable-next-line @next/next/no-img-element -- small local picture */}
                <img src={`/models/${id}.webp`} alt="" className="tile aspect-square w-16 shrink-0 rounded-md sm:w-20 object-contain" />
                <span><span className="block font-extrabold leading-snug">{DEMOS[id].objectName}</span><span className="mt-1 flex items-center gap-1.5 text-[0.95rem] text-soft"><Emblem rarity={DEMOS[id].rarity} /> {DEMOS[id].module}, {rarityName(DEMOS[id].rarity).toLowerCase()}</span></span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
