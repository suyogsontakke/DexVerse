import "server-only";
import { ApiError, GoogleGenAI, type ThinkingLevel } from "@google/genai";
import { z } from "zod";

const MAX_BYTES = 4 * 1024 * 1024;
const PER_MINUTE = 10;
/** For all visitors of a route together. The address below can be faked, so it can't be the only limit on the quota. */
const TOTAL_PER_MINUTE = 60;

type Picture = { mimeType: string; data: string };

export const fail = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status });

/** The only place the key is read. "server-only" breaks the build if a browser file ever imports this one. */
function settings() {
  const key = process.env.GEMINI_API_KEY?.trim();
  const models = (process.env.GEMINI_MODEL ?? "").split(",").map((m) => m.trim()).filter(Boolean);
  return key && key !== "replace_with_your_real_key" && models.length ? { key, models } : null;
}

export const isConfigured = () => settings() !== null;

/** Trusts the file's own signature, not the type the browser claims. */
function sniff(b: Uint8Array) {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

// shortcut: in-memory and per server process, move to a shared store if this is deployed publicly at scale.
const hits = new Map<string, number[]>();
const totals = new Map<string, number[]>();
function overLimit(route: string, ip: string) {
  const now = Date.now();
  const who = `${route} ${ip}`;
  if (hits.size > 5000) hits.clear();
  const recent = (times: number[] = []) => times.filter((t) => now - t < 60_000);
  const own = recent(hits.get(who));
  const all = recent(totals.get(route));
  if (own.length >= PER_MINUTE || all.length >= TOTAL_PER_MINUTE) return true;
  hits.set(who, [...own, now]);
  totals.set(route, [...all, now]);
  return false;
}

/** Reads and checks the uploaded form. Returns a Response when something is wrong with it. Each route has its own limit. */
export async function readForm(request: Request, route: string) {
  if (!isConfigured()) return fail(503, "not_configured", "Live scanning isn't set up. Add GEMINI_API_KEY and GEMINI_MODEL to .env.local and restart the app, or try a demo scan.");
  if (Number(request.headers.get("content-length")) > MAX_BYTES + 10_000) return fail(413, "too_large", "That image is too large to scan. Try a smaller photo.");
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "bad_request", "The photo didn't arrive in one piece. Try again.");
  }
  let image: Picture | null = null;
  const file = form.get("image");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_BYTES) return fail(413, "too_large", "That image is too large to scan. Try a smaller photo.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mimeType = sniff(bytes);
    if (!mimeType) return fail(415, "unsupported", "That file isn't a JPG, PNG or WebP image.");
    image = { mimeType, data: Buffer.from(bytes).toString("base64") };
  }
  const name = form.get("name");
  const text = typeof name === "string" ? name.trim().slice(0, 400) : "";
  if (!image && !text) return fail(400, "no_image", "No photo was sent. Choose one and try again.");
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (overLimit(route, ip)) return fail(429, "rate_limited", "That's a lot of scans in one minute. Wait a moment and try again.");
  return { image, text };
}

const passing = (error: unknown) => error instanceof ApiError && (error.status === 429 || error.status >= 500);

/**
 * Runs the attempts in order and resolves with the first answer. The next one starts as soon as one fails for a
 * passing reason, or joins in after `patience` ms of silence. Each model has its own capacity and quota.
 */
function firstAnswer(attempts: (() => Promise<string>)[], patience: number) {
  return new Promise<string>((resolve, reject) => {
    let next = 0;
    let open = 0;
    let settled = false;
    let timer: ReturnType<typeof setTimeout>;
    const start = () => {
      clearTimeout(timer);
      if (settled || next >= attempts.length) return;
      open++;
      attempts[next++]().then(
        (text) => { settled = true; clearTimeout(timer); resolve(text); },
        (error) => {
          open--;
          if (settled) return;
          if (passing(error) && next < attempts.length) return start();
          if (passing(error) && open > 0) return;
          settled = true;
          clearTimeout(timer);
          reject(error);
        },
      );
      timer = setTimeout(start, patience);
    };
    start();
  });
}

/** Asks Gemini for JSON in the shape of `schema`, and hands the text to `parse`. */
export async function ask<T>(request: Request, options: { system: string; schema: z.ZodType; image: Picture | null; text: string; patience: number; thinking?: ThinkingLevel; parse: (text: string) => T }) {
  const { key, models } = settings()!;
  const ai = new GoogleGenAI({ apiKey: key });
  const done = new AbortController();
  const abortSignal = AbortSignal.any([request.signal, done.signal, AbortSignal.timeout(45_000)]);
  const generate = async (model: string) => {
    const response = await ai.models.generateContent({
      model,
      contents: [...(options.image ? [{ inlineData: options.image }] : []), { text: options.text }],
      config: {
        systemInstruction: options.system,
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(options.schema),
        httpOptions: { retryOptions: { attempts: 1 } },
        abortSignal,
        ...(options.thinking && { thinkingConfig: { thinkingLevel: options.thinking } }),
      },
    });
    return response.text ?? "";
  };
  let text: string;
  try {
    text = await firstAnswer([...models, ...models].map((model) => () => generate(model)), options.patience);
    done.abort();
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 0;
    // Status only: the full error can echo request details.
    console.error("Gemini request failed, status", status);
    if (status === 429) return fail(429, "rate_limited", "The Gemini quota for this key is used up for now. Wait a minute and try again.");
    if (status === 400 || status === 401 || status === 403 || status === 404) return fail(502, "rejected", "Gemini rejected the request. Check GEMINI_API_KEY and GEMINI_MODEL in .env.local.");
    if (status === 503) return fail(503, "busy", "Gemini is very busy right now. Try again in a moment.");
    return fail(502, "unavailable", "Gemini didn't answer. Check the connection and try again.");
  }
  try {
    return Response.json(options.parse(text));
  } catch {
    return fail(502, "bad_response", "Gemini's answer couldn't be read. Try again, or use a clearer photo.");
  }
}
