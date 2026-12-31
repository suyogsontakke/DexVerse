// Talks to the Google Gemini API. This is the only file that uses the API key.
import { ScanError } from './errors.mjs';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
const WAIT_MS = 10_000;       // do not wait long while another try is left
const LAST_WAIT_MS = 20_000;  // last try: wait longer
const REST_MS = 5 * 60_000;   // a busy main model is skipped for 5 minutes

// Problems where another try can help.
const TRY_NEXT = new Set(['RATE_LIMIT', 'BUSY', 'TIMEOUT', 'MODEL_NOT_FOUND', 'BAD_REPLY']);

/** Sends one prompt + one photo, returns { data, model }. `data` follows `schema`. */
export async function askGemini({ prompt, image, schema, config }) {
  if (!config.apiKey) {
    throw new ScanError('NO_KEY', 503, 'The Gemini API key is missing or still a placeholder. Set GEMINI_API_KEY in Settings > Secrets and restart the server.');
  }
  // Order: main model, backup, second backup, then the first backup once more.
  // If the main model was busy a moment ago, skip it so the user does not wait for it again.
  const [main, ...backups] = config.models;
  const mainResting = backups.length > 0 && config.restUntil.get(main) > Date.now();
  const tries = [...(mainResting ? [] : [main]), ...backups, backups[0] ?? main];

  let lastError;
  for (const [i, model] of tries.entries()) {
    try {
      const waitMs = i === tries.length - 1 ? LAST_WAIT_MS : WAIT_MS;
      return { data: await askOneModel(model, { prompt, image, schema, config, waitMs }), model };
    } catch (error) {
      if (!TRY_NEXT.has(error.code)) throw error;
      lastError = error;
      if (model === main && error.code !== 'BAD_REPLY') config.restUntil.set(main, Date.now() + REST_MS);
    }
  }
  throw lastError;
}

async function askOneModel(model, { prompt, image, schema, config, waitMs }) {
  let response, body;
  try {
    response = await config.fetch(`${BASE}${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.apiKey },
      signal: AbortSignal.timeout(waitMs),
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ inlineData: image }, { text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json', // reply must be JSON, not free text
          responseJsonSchema: schema,           // and must have exactly these fields
          thinkingConfig: { thinkingLevel: 'LOW' }, // faster scans
        },
      }),
    });
    body = await response.json().catch(() => null);
  } catch (error) {
    if (error.name === 'TimeoutError') throw new ScanError('TIMEOUT', 504, 'The AI took too long to answer. Please scan again.');
    throw new ScanError('NETWORK', 502, 'Could not reach the AI service. Check your internet connection and scan again.');
  }
  if (!response.ok) throw explainHttpError(response.status, body, model);

  const candidate = body?.candidates?.[0];
  if (body?.promptFeedback?.blockReason || /SAFETY|PROHIBITED|BLOCKLIST/.test(candidate?.finishReason ?? '')) {
    throw new ScanError('BLOCKED', 422, 'The AI refused this photo for safety reasons. Try a different photo.');
  }
  const text = (candidate?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('');
  try {
    const data = JSON.parse(text);
    if (candidate.finishReason !== 'STOP' || !data || typeof data !== 'object') throw new Error();
    return data;
  } catch {
    throw new ScanError('BAD_REPLY', 502, 'The AI sent an incomplete answer. Please scan again.');
  }
}

function explainHttpError(status, body, model) {
  const detail = `${body?.error?.message ?? ''} ${JSON.stringify(body?.error?.details ?? '')}`;
  // Shown in the server terminal only. Google's message does not include our key.
  console.error(`Gemini error ${status} (${model}): ${body?.error?.message ?? 'no details'}`);
  if (status === 401 || status === 403 || /API[_ ]key/i.test(detail)) {
    return new ScanError('BAD_KEY', 502, 'Google rejected the API key. Check GEMINI_API_KEY in Settings > Secrets. A brand new key can need about a minute to start working.');
  }
  if (status === 429) return new ScanError('RATE_LIMIT', 429, 'The free AI limit is used up for now. Wait a minute and scan again.');
  if (status === 404) return new ScanError('MODEL_NOT_FOUND', 502, `The AI model "${model}" is not available. Check GEMINI_MODEL in .env.`);
  if (status >= 500) return new ScanError('BUSY', 503, 'The AI service is busy right now. Please scan again in a moment.');
  return new ScanError('AI_ERROR', 502, 'The AI could not process this photo. Try another photo.');
}
