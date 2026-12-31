import { Lightbulb, Recycle, Soup, Sprout, TrafficCone, type LucideIcon } from "lucide-react";
import type { ModelId } from "./models";
import type { ModuleId } from "./scan-schema";

type ModuleInfo = {
  icon: LucideIcon;
  /** Its cartoon on the home page. */
  model: ModelId;
  scope: string;
  gives: string;
};

export const MODULES: Record<ModuleId, ModuleInfo> = {
  EcoDex: {
    icon: Recycle,
    model: "bottle",
    scope: "Waste and materials",
    gives: "Find out what something is made of, which bin it belongs in, and whether it has another use first.",
  },
  CivicDex: {
    icon: TrafficCone,
    model: "pothole",
    scope: "Streets and shared places",
    gives: "Get a severity estimate for potholes, overflowing bins and broken lights, then draft a report to send yourself.",
  },
  PlantDex: {
    icon: Sprout,
    model: "pothos",
    scope: "Plants, indoors and out",
    gives: "Learn a plant's likely name, how much water and light it wants, and what a yellow leaf might mean.",
  },
  FoodDex: {
    icon: Soup,
    model: "tomatoes",
    scope: "Food and packaging",
    gives: "Store food so it lasts, and get ideas for using it while it is still good. You check the label and the smell.",
  },
  LearnDex: {
    icon: Lightbulb,
    model: "moka",
    scope: "Everyday objects",
    gives: "Point at an object you can't name. See what it is for, how it works, and a few short facts.",
  },
};

const HOME: Partial<Record<ModelId, ModuleId>> = { cone: "CivicDex", snakeplant: "PlantDex", bananas: "FoodDex", bulb: "LearnDex", box: "EcoDex", can: "EcoDex", moldavite: "EcoDex" };
/** The Dex a hand-made cartoon belongs to. */
export const modelModule = (id: ModelId): ModuleId => HOME[id] ?? (Object.keys(MODULES) as ModuleId[]).find((m) => MODULES[m].model === id)!;
