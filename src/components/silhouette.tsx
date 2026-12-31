import { Apple, Armchair, Banana, BatteryMedium, Bean, Book, BottleWine, Box, BusFront, Carrot, CircleDot, Cherry, Clover, Coffee, CookingPot, Croissant, CupSoda, Egg, FireExtinguisher, Flower, Flower2, Glasses, Guitar, Headphones, Key, Keyboard, LampCeiling, Leaf, Lightbulb, Lock, Milk, Newspaper, Octagon, Pizza, Scissors, ShoppingBag, Shrub, Smartphone, Soup, Sprout, TrafficCone, Trash2, TreeDeciduous, TreePalm, TrainFrontTunnel, Umbrella, Watch, Citrus, Wheat, Construction, type LucideIcon } from "lucide-react";
import type { Entry } from "@/lib/catalogue";

const SHAPES: Record<string, LucideIcon> = {
  "plastic-bottle": Milk, "glass-bottle": BottleWine, "drink-can": CupSoda, "cardboard-box": Box, newspaper: Newspaper, battery: BatteryMedium, "plastic-bag": ShoppingBag, "food-tin": Soup, "glass-jar": CookingPot, "old-phone": Smartphone,
  pothole: Construction, "traffic-cone": TrafficCone, streetlight: LampCeiling, "public-bin": Trash2, "fire-hydrant": FireExtinguisher, "manhole-cover": CircleDot, "road-sign": Octagon, "public-bench": Armchair, "traffic-light": TrainFrontTunnel, "bus-stop": BusFront,
  pothos: Leaf, "snake-plant": Sprout, cactus: Shrub, rose: Flower, fern: Wheat, sunflower: Flower2, succulent: Sprout, tree: TreeDeciduous, bonsai: TreePalm, "four-leaf-clover": Clover,
  banana: Banana, apple: Apple, tomato: Cherry, bread: Croissant, egg: Egg, carrot: Carrot, rice: Bean, cheese: Pizza, lemon: Citrus, onion: Bean,
  mug: Coffee, "light-bulb": Lightbulb, key: Key, scissors: Scissors, book: Book, headphones: Headphones, umbrella: Umbrella, watch: Watch, guitar: Guitar, typewriter: Keyboard,
};

/** An entry nobody has found yet: a dark shape behind a lock. */
export function Silhouette({ entry }: { entry: Entry }) {
  const Icon = SHAPES[entry.id] ?? Glasses;
  return (
    <span className="slot-pic relative grid place-items-center overflow-hidden">
      <Icon aria-hidden strokeWidth={1.5} fill="currentColor" className="size-[58%]" />
      <span aria-hidden className="absolute bottom-1.5 right-1.5 grid size-7 place-items-center rounded-md bg-gold text-night"><Lock size={16} strokeWidth={2.5} /></span>
    </span>
  );
}
