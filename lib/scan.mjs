// Runs one full scan. Used by server.mjs (laptop) and api/scan.mjs (Vercel).
import { visionAgent, routerAgent, moduleAgent } from './agents.mjs';
import { MODULES } from './modules.mjs';
import { ScanError } from './errors.mjs';

export const MAX_BODY_BYTES = 4_000_000; // Vercel accepts at most 4.5 MB

const restUntil = new Map(); // which models are busy, and until when (see gemini.mjs)

export function getConfig(env = process.env) {
  const rawKey = env.GEMINI_API_KEY?.trim() || '';
  const apiKey = rawKey === 'MY_GEMINI_API_KEY' ? '' : rawKey;
  const models = [env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash', env.GEMINI_FALLBACK_MODEL?.trim() || 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
  return { apiKey, models: [...new Set(models)], fetch: globalThis.fetch, restUntil };
}

function readImage(value) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof value === 'string' ? value : '');
  if (!match) throw new ScanError('BAD_IMAGE', 400, 'Please send a JPG, PNG or WebP photo.');
  return { mimeType: match[1], data: match[2] };
}

export async function runScan(body, config) {
  const image = readImage(body?.image);
  const chosen = body.module || null;
  if (chosen && !Object.hasOwn(MODULES, chosen)) throw new ScanError('BAD_MODULE', 400, 'Unknown module.');

  const start = Date.now();
  const vision = await visionAgent(image, config);
  const visionDone = Date.now();
  const route = routerAgent(vision, chosen);
  const answer = await moduleAgent(route.module, vision, image, config);
  const end = Date.now();

  return {
    name: vision.name,
    confidence: vision.confidence, // the AI's own estimate, not a measured accuracy
    evidence: vision.evidence,
    module: route.module,
    suggestedModule: route.suggested,
    routeReason: route.reason,
    ...answer,
    timing: { visionMs: visionDone - start, moduleMs: end - visionDone },
  };
}

/** Turns a scan (or any error) into { status, json }. */
export async function handleScan(body, config = getConfig()) {
  try {
    return { status: 200, json: await runScan(body, config) };
  } catch (error) {
    if (error instanceof ScanError) return { status: error.status, json: { error: error.message, code: error.code } };
    console.error('Unexpected scan error:', error);
    return { status: 500, json: { error: 'Something went wrong on the server. Please scan again.', code: 'SERVER' } };
  }
}
