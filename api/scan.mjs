// Vercel version of POST /api/scan. On the laptop, server.mjs does this job.
import { handleScan } from '../lib/scan.mjs';

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const { status, json } = await handleScan(body);
  return Response.json(json, { status });
}
