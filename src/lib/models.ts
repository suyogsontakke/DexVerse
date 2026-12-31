export type ModelId = "bottle" | "pothole" | "pothos" | "tomatoes" | "moka" | "box" | "snakeplant" | "bananas" | "can" | "moldavite" | "cone" | "bulb";

/** Whole names only, so "banana bread" or "can opener" don't get the wrong model. */
const NAMES: [RegExp, ModelId][] = [
  [/^(bunch of )?bananas?$/, "bananas"],
  [/^(corrugated )?(cardboard|shipping|delivery|moving) box$/, "box"],
  [/^((empty|crushed) )?(alumini?um|soda|drinks?|beer|beverage)( \w+)? can$/, "can"],
  [/^((empty|clear) )?(plastic|pet)( \w+)? bottle$/, "bottle"],
  [/^(incandescent |led )?light ?bulb$/, "bulb"],
  [/^(orange )?traffic cone$/, "cone"],
  [/^(road )?pothole$/, "pothole"],
  [/^(golden )?pothos( plant)?$/, "pothos"],
  [/^snake plant$/, "snakeplant"],
  [/^(cherry |ripe )?tomato(es)?$/, "tomatoes"],
  [/^moka pot$/, "moka"],
];

/** The cartoon that matches a find's name, if there is one. */
export const modelFor = (name: string) => NAMES.find(([pattern]) => pattern.test(name.toLowerCase().replace(/\(.*?\)/g, "").trim()))?.[1];
