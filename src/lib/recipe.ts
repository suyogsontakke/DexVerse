import { z } from "zod";

/** A model described as a short list of parts. Gemini writes it, sculpt.ts builds it. */
const vector = z.array(z.number()).min(3).max(3);

export const SHAPES = ["box", "ball", "cylinder", "ring", "lathe", "tube", "slab"] as const;

const part = z.object({
  shape: z.enum(SHAPES),
  color: z.string().describe("#rrggbb"),
  at: vector.describe("Centre: x right, y up, z towards the viewer"),
  size: vector.describe("Width, height, depth"),
  turn: vector.describe("Rotation in degrees about x, y, z"),
  points: z.array(z.array(z.number()).min(2).max(3)).describe("Only for lathe, tube and slab, otherwise empty"),
  round: z.number().describe("Box only: 0 sharp to 1 pillow-soft"),
  taper: z.number().describe("Cylinder only: top width divided by bottom width"),
  shiny: z.boolean(),
  mirror: z.boolean().describe("Adds a second copy on the other side, x flipped"),
});

export const recipeSchema = z.object({
  parts: z.array(part).min(1),
  faceY: z.number().describe("Height of the smiling face on the front of the biggest part"),
  faceSize: z.number().describe("1 is a face 40 units wide, 0 is no added face"),
});

export type Part = z.infer<typeof part>;
export type Recipe = z.infer<typeof recipeSchema>;

const MAX_PARTS = 30;
const MAX_POINTS = 24;
const POINTS_NEEDED: Partial<Record<Part["shape"], number>> = { lathe: 2, tube: 2, slab: 3 };

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

export const parseRecipe = (text: string) => readRecipe(JSON.parse(text));

/** Checks a received or stored recipe and makes it safe to build. A bad part is dropped, an empty result throws. */
export function readRecipe(value: unknown): Recipe {
  const raw = z.object({ parts: z.array(z.unknown()), faceY: z.number().catch(0), faceSize: z.number().catch(1) }).parse(value);
  const parts = raw.parts.slice(0, MAX_PARTS).flatMap((item) => {
    const { success, data } = part.safeParse(item);
    if (!success || !/^#[0-9a-f]{6}$/i.test(data.color)) return [];
    const points = data.points.slice(0, MAX_POINTS).map((p) => p.map((n) => clamp(n, -200, 200)));
    if (points.length < (POINTS_NEEDED[data.shape] ?? 0) || (data.shape === "tube" && points.some((p) => p.length < 3))) return [];
    return [{
      ...data,
      points,
      at: data.at.map((n) => clamp(n, -200, 200)),
      size: data.size.map((n) => clamp(Math.abs(n), 1, 300)),
      round: clamp(data.round, 0, 1),
      taper: clamp(data.taper, 0, 4),
    }];
  });
  if (!parts.length) throw new Error("No usable parts");
  return { parts, faceY: clamp(raw.faceY, -200, 200), faceSize: raw.faceSize <= 0 ? 0 : clamp(raw.faceSize, 0.4, 1.6) };
}
