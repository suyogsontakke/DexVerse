import type { Rarity } from "./rarity.ts";
import type { ModuleId } from "./scan-schema.ts";

/** One slot of the guide everybody tries to fill. Other finds are kept too, and count as extras. */
export type Entry = { id: string; module: ModuleId; name: string; also?: string[]; rarity: Exclude<Rarity, "unknown">; hint: string };

const list = (module: ModuleId, entries: Omit<Entry, "module" | "rarity">[], uncommon: string[] = []): Entry[] =>
  entries.map((e) => ({ ...e, module, rarity: uncommon.includes(e.id) ? "uncommon" : "common" }));

export const CATALOGUE: Entry[] = [
  ...list("EcoDex", [
    { id: "plastic-bottle", name: "Plastic bottle", also: ["plastic water bottle", "water bottle", "pet bottle"], hint: "Check the recycling bin or your bag." },
    { id: "glass-bottle", name: "Glass bottle", also: ["wine bottle", "beer bottle"], hint: "Often waiting by the kitchen sink." },
    { id: "drink-can", name: "Drink can", also: ["aluminum can", "aluminium can", "soda can", "beer can"], hint: "Shops, parks and lunch tables." },
    { id: "cardboard-box", name: "Cardboard box", also: ["shipping box", "delivery box"], hint: "Every delivery leaves one behind." },
    { id: "newspaper", name: "Newspaper", hint: "Try a station, a café or a neighbor." },
    { id: "battery", name: "Battery", also: ["aa battery", "aaa battery"], hint: "Look inside a remote control." },
    { id: "plastic-bag", name: "Plastic bag", also: ["shopping bag", "plastic shopping bag"], hint: "Many homes keep a bag full of them." },
    { id: "food-tin", name: "Food tin", also: ["tin can", "canned food"], hint: "At the back of the cupboard." },
    { id: "glass-jar", name: "Glass jar", also: ["jam jar", "jar"], hint: "Jam, pickles or pasta sauce." },
    { id: "old-phone", name: "Old phone", also: ["broken phone", "feature phone", "old mobile phone"], hint: "Many drawers hide one." },
  ], ["old-phone"]),
  ...list("CivicDex", [
    { id: "pothole", name: "Pothole", also: ["road pothole"], hint: "Quiet side streets have the most." },
    { id: "traffic-cone", name: "Traffic cone", also: ["orange traffic cone"], hint: "Wherever the road is being fixed." },
    { id: "streetlight", name: "Streetlight", also: ["street light", "street lamp", "broken streetlight"], hint: "Look up on your way home." },
    { id: "public-bin", name: "Public bin", also: ["overflowing bin", "trash can", "litter bin", "garbage bin"], hint: "Near a park gate or a bus stop." },
    { id: "fire-hydrant", name: "Fire hydrant", also: ["hydrant"], hint: "Close to the curb, often painted." },
    { id: "manhole-cover", name: "Manhole cover", also: ["manhole"], hint: "Underfoot. Mind the traffic." },
    { id: "road-sign", name: "Road sign", also: ["street sign", "stop sign", "traffic sign"], hint: "At almost any junction." },
    { id: "public-bench", name: "Public bench", also: ["park bench", "bench"], hint: "Take a seat while you are there." },
    { id: "traffic-light", name: "Traffic light", also: ["traffic signal", "traffic lights"], hint: "At a busy crossing." },
    { id: "bus-stop", name: "Bus stop", also: ["bus shelter"], hint: "Someone near you is waiting at one." },
  ], ["fire-hydrant"]),
  ...list("PlantDex", [
    { id: "pothos", name: "Pothos", also: ["golden pothos", "pothos plant"], hint: "It trails from shelves in many offices." },
    { id: "snake-plant", name: "Snake plant", hint: "Tall, striped and hard to kill." },
    { id: "cactus", name: "Cactus", hint: "On a sunny windowsill." },
    { id: "rose", name: "Rose", also: ["rose bush", "red rose"], hint: "Gardens and flower stalls." },
    { id: "fern", name: "Fern", also: ["boston fern"], hint: "Damp, shady corners." },
    { id: "sunflower", name: "Sunflower", hint: "Late summer, facing the morning sun." },
    { id: "succulent", name: "Succulent", also: ["aloe vera", "echeveria", "jade plant"], hint: "Small pots with thick leaves." },
    { id: "tree", name: "Tree", also: ["oak tree", "maple tree", "palm tree", "pine tree"], hint: "Step outside and choose your favorite." },
    { id: "bonsai", name: "Bonsai", also: ["bonsai tree"], hint: "A whole tree in a shallow pot." },
    { id: "four-leaf-clover", name: "Four-leaf clover", also: ["four leaf clover"], hint: "Bring patience and a patch of clover." },
  ], ["bonsai", "four-leaf-clover"]),
  ...list("FoodDex", [
    { id: "banana", name: "Banana", also: ["bunch of bananas"], hint: "Best scanned before it turns brown." },
    { id: "apple", name: "Apple", also: ["red apple", "green apple"], hint: "In most fruit bowls." },
    { id: "tomato", name: "Tomato", also: ["cherry tomato"], hint: "Keep it out of the fridge for flavor." },
    { id: "bread", name: "Bread", also: ["loaf of bread", "bread loaf", "sliced bread"], hint: "Follow the smell to a bakery." },
    { id: "egg", name: "Egg", also: ["chicken egg", "carton of eggs"], hint: "Check the date on the carton." },
    { id: "carrot", name: "Carrot", hint: "The tops are edible too." },
    { id: "rice", name: "Rice", also: ["bowl of rice", "cooked rice", "white rice"], hint: "Cooked or dry, both count." },
    { id: "cheese", name: "Cheese", also: ["cheddar cheese"], hint: "Any kind will do." },
    { id: "lemon", name: "Lemon", hint: "Sour, yellow and useful for cleaning." },
    { id: "onion", name: "Onion", also: ["red onion"], hint: "Somewhere dark in the kitchen." },
  ]),
  ...list("LearnDex", [
    { id: "mug", name: "Mug", also: ["coffee mug", "cup", "coffee cup"], hint: "Probably within reach right now." },
    { id: "light-bulb", name: "Light bulb", also: ["lightbulb", "led bulb", "led light bulb"], hint: "Switch it off before you look closely." },
    { id: "key", name: "Key", also: ["house key", "door key"], hint: "In your pocket. Hide its teeth in the photo." },
    { id: "scissors", name: "Scissors", also: ["pair of scissors"], hint: "In the drawer with everything else." },
    { id: "book", name: "Book", also: ["paperback book", "hardcover book", "notebook"], hint: "Any page of any shelf." },
    { id: "headphones", name: "Headphones", also: ["wireless headphones", "vintage headphones", "headset"], hint: "Ask the person who can't hear you." },
    { id: "umbrella", name: "Umbrella", hint: "It appears when it rains." },
    { id: "watch", name: "Watch", also: ["wristwatch", "analog watch", "digital watch"], hint: "Someone near you wears one." },
    { id: "guitar", name: "Guitar", also: ["acoustic guitar", "classical guitar", "electric guitar"], hint: "Music shops let you look." },
    { id: "typewriter", name: "Typewriter", hint: "Flea markets and old offices." },
  ], ["typewriter", "guitar"]),
];

const plain = (name: string) => name.toLowerCase().replace(/\(.*?\)/g, "").replace(/^(an?|the)\s+/, "").replace(/\s+/g, " ").trim();
const singular = (name: string) => name.replace(/(?<=o)es$|(?<!s)s$/, "");

type Named = { objectName: string; module: ModuleId; needsRescan: boolean; entry?: string };

/** The slot a find fills: the one Gemini picked if it belongs to the same Dex, or else an exact name match. */
export function entryFor({ objectName, module, needsRescan, entry }: Named): string | undefined {
  if (needsRescan) return undefined;
  const own = CATALOGUE.filter((e) => e.module === module);
  const name = plain(objectName);
  return (own.find((e) => e.id === entry) ?? own.find((e) => [e.name, ...(e.also ?? [])].some((n) => [name, singular(name)].includes(n.toLowerCase()))))?.id;
}

/** How much of the guide is filled, in one Dex or in all of them. */
export function completion(finds: { entry?: string }[], module?: ModuleId) {
  const found = new Set(finds.map((f) => f.entry));
  const slots = CATALOGUE.filter((e) => !module || e.module === module);
  return { found: slots.filter((e) => found.has(e.id)).length, total: slots.length };
}
