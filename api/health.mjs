// Vercel version of GET /api/health. Says only whether a key exists, never the key itself.
import { getConfig } from '../lib/scan.mjs';

export function GET() {
  return Response.json({ keyConfigured: Boolean(getConfig().apiKey) });
}
