"use client";

import { Copy, Download, ImageDown, MapPin } from "lucide-react";
import { useId, useState } from "react";
import { record, type Find } from "@/lib/store";
import { copyText } from "./result";
import { CardImage } from "./dex-card";

const LEVELS = ["Low", "Moderate", "High"] as const;

function guessSeverity(find: Find) {
  const text = find.details.find((d) => /severity/i.test(d))?.toLowerCase() ?? "";
  return text.includes("high") ? "High" : text.includes("low") ? "Low" : "Moderate";
}

const GEO_ERRORS: Record<number, string> = {
  1: "Location permission is off. Type the place instead, or leave it blank.",
  2: "Your position isn't available right now. Type the place instead.",
  3: "Finding your position took too long. Try again or type the place.",
};

export function Report({ find }: { find: Find }) {
  const id = useId();
  const [issue, setIssue] = useState(find.objectName);
  const [severity, setSeverity] = useState<string>(() => guessSeverity(find));
  const [description, setDescription] = useState(find.summary);
  const [place, setPlace] = useState("");
  const [asking, setAsking] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");

  const text = [
    "Issue report (draft)",
    "",
    `Issue: ${issue.trim() || "Not given"}`,
    `Severity: ${severity} (estimate from a photo)`,
    `Location: ${place.trim() || "Not given"}`,
    "",
    description.trim() || "No description given.",
    "",
    ...(find.demo ? ["DEMO ONLY: this is an example, not a real issue. Don't send it."] : []),
    "Prepared with DEXVERSE. Not yet submitted to any authority.",
  ].join("\n");

  function locate() {
    setGeoError("");
    if (!navigator.geolocation) return setGeoError("This browser can't share a location. Type the place instead.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPlace(`${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)} (within about ${Math.round(coords.accuracy)} m)`);
        setLocating(false);
        setAsking(false);
      },
      (error) => {
        setGeoError(GEO_ERRORS[error.code] ?? GEO_ERRORS[2]);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  async function copy() {
    if (await copyText(text, "Report copied")) record("report", find, "Report copied");
  }

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "issue-report.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    record("report", find, "Report downloaded");
  }

  return (
    <section aria-label="Issue report" className="pop-in mt-8 rounded-xl border border-line bg-paper p-4 sm:p-6">
      <h3 className="font-display text-2xl font-bold">Prepare your report</h3>
      <p className="mt-2 max-w-prose">DEXVERSE doesn&apos;t send this anywhere. Edit the draft, then paste it into your city&apos;s app, website or email.</p>
      <div className="mt-5 grid gap-6 md:grid-cols-2 lg:gap-x-12">
        <div className="space-y-4">
          <div>
            <label htmlFor={`${id}-issue`} className="mb-1 block font-semibold">Issue type</label>
            <input id={`${id}-issue`} className="field" maxLength={120} value={issue} onChange={(e) => setIssue(e.target.value)} />
          </div>
          <div>
            <label htmlFor={`${id}-severity`} className="mb-1 block font-semibold">Estimated severity</label>
            <select id={`${id}-severity`} className="field" value={severity} onChange={(e) => setSeverity(e.target.value)}>
              {LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${id}-text`} className="mb-1 block font-semibold">Description</label>
            <textarea id={`${id}-text`} rows={5} className="field" maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div>
            <label htmlFor={`${id}-place`} className="mb-1 block font-semibold">Location (optional)</label>
            <input id={`${id}-place`} className="field" maxLength={200} placeholder="Street, landmark or pole number" value={place} onChange={(e) => setPlace(e.target.value)} />
            {asking ? (
              <div className="mt-3 bg-lift p-3">
                <p>Your browser will ask for permission. The position goes into this draft only and isn&apos;t stored.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="btn" disabled={locating} onClick={locate}>{locating ? "Finding you…" : "Allow and fill in"}</button>
                  <button type="button" className="btn border-transparent" onClick={() => setAsking(false)}>Not now</button>
                </div>
              </div>
            ) : (
              <button type="button" className="mt-2 inline-flex min-h-11 items-center gap-2 whitespace-nowrap font-semibold underline underline-offset-4" onClick={() => setAsking(true)}><MapPin size={18} aria-hidden /> Use my current location</button>
            )}
            {geoError && <p role="alert" className="mt-2 font-semibold text-alarm">{geoError}</p>}
          </div>
        </div>
        <div>
          <h4 className="font-semibold">Review before you send it</h4>
          <div className="mt-1 rounded-lg border border-rule bg-card p-4">
            <CardImage find={find} className="mb-4 h-40 rounded-lg" />
            <pre className="whitespace-pre-wrap font-sans text-base wrap-anywhere">{text}</pre>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="btn btn-main" onClick={copy}><Copy size={19} aria-hidden /> Copy report</button>
            <button type="button" className="btn" onClick={download}><Download size={19} aria-hidden /> Download text</button>
            {find.photo && <a className="btn" href={find.photo} download="issue-photo.jpg"><ImageDown size={19} aria-hidden /> Download photo</a>}
          </div>
        </div>
      </div>
    </section>
  );
}
