import { ThinkingLevel } from "@google/genai";
import { ask, readForm } from "@/lib/gemini";
import { parseRecipe, recipeSchema } from "@/lib/recipe";
import { SCULPT_PROMPT } from "@/lib/sculpt-prompt";

/** Turns a photo, or just a find's name, into a parts list the browser builds in 3D. */
export async function POST(request: Request) {
  const form = await readForm(request, "model");
  if (form instanceof Response) return form;
  return ask(request, { system: SCULPT_PROMPT, schema: recipeSchema, image: form.image, patience: 14_000, thinking: ThinkingLevel.MEDIUM, text: `Model this object: ${form.text || "the main subject"}`, parse: parseRecipe });
}
