import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { ModelId } from "./models";
import { face, faceted, INK, lathe, place, solid, tapered } from "./toon";

/** Every model fits a 180 unit cube, stands on y = -82 and faces +z. */
export type Character = {
  body: THREE.Group;
  /** How far the camera looks down on it, in radians. */
  look: number;
  /** Radius of the shadow it stands on. */
  base: number;
  /** Where its shadow lies, when that is not the usual floor. */
  floor?: number;
};

const FLOOR = -82;
const box = (w: number, h: number, d: number, r = 3) => new RoundedBoxGeometry(w, h, d, 3, r);
const curve = (...points: [number, number, number][]) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
const group = (...parts: THREE.Object3D[]) => new THREE.Group().add(...parts);

function bottle(): Character {
  const cap = new THREE.CylinderGeometry(20, 20, 19, 192, 1);
  const at = cap.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const grip = 1 + 0.04 * Math.cos(24 * Math.atan2(at.getX(i), at.getZ(i)));
    at.setXYZ(i, at.getX(i) * grip, at.getY(i), at.getZ(i) * grip);
  }
  cap.computeVertexNormals();
  const code = solid(new THREE.TorusGeometry(6, 1.1, 6, 3), INK, { line: false });
  const shoulder = new THREE.SplineCurve([[40, 8], [39, 23], [32, 38], [21, 50], [16.5, 58], [16, 66]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(28).map((p): [number, number] => [p.x, p.y]);
  return {
    look: 0.14,
    base: 48,
    body: group(
      solid(lathe([[0, FLOOR], [34, FLOOR], [39, -77], [40, -70], [40, -60], [37.5, -56], [40, -52], [37.5, -48], [40, -44], [40, 8]]), "#55bdd8", { gloss: true }),
      solid(lathe(shoulder), "#dff5f4", { gloss: true }),
      solid(lathe([[41.5, -36], [42, -34], [42, 6], [41.5, 8]]), "#ffc531"),
      place(solid(cap, "#4c9a3a", { gloss: true }), 0, 73, 0),
      solid(lathe([[19, 58], [20, 60], [19, 62]]), "#4c9a3a"),
      face({ y: -11, z: 42.4, bend: 42, size: 1.05 }),
      place(code, 0, -70, 40, 0, 0, Math.PI / 2),
    ),
  };
}

function pothole(): Character {
  const blob = (base: number, wobble: number, shift: number) => {
    const shape = new THREE.Shape();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const r = base + wobble * Math.sin(3 * a + shift) + wobble * 0.6 * Math.cos(5 * a);
      shape[i ? "lineTo" : "moveTo"](Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.85);
    }
    return shape;
  };
  const flat = (shape: THREE.Shape, height: number) => new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2);
  const top = FLOOR + 46;
  const cone = group(
    place(solid(box(38, 5, 38, 2), "#f0702e"), 0, 2.5, 0),
    solid(lathe([[15, 5], [4, 48], [0, 50]]), "#f98a3c", { gloss: true }),
    solid(lathe([[12.6, 17], [9.4, 29.5]]), "#fffaf0", { line: false }),
    solid(lathe([[13, 17], [9.9, 29.5]]), "#fffaf0", { line: false }),
  );
  const dash = () => solid(box(26, 1.6, 7, 0.7), "#fffaf0", { line: false });
  return {
    look: 0.5,
    base: 70,
    body: group(
      place(solid(box(172, 46, 120, 7), "#8d8a9c"), 0, FLOOR + 23, 0),
      place(solid(flat(blob(36, 4, 0.4), 2), "#6b677c"), 0, top, 2),
      place(solid(flat(blob(30, 3, 0.9), 3), "#3a3549", { line: false }), 0, top, 2),
      place(solid(flat(blob(21, 2.4, 1.6), 4), "#6cc7e6", { line: false }), 2, top, 5),
      place(dash(), -66, top + 0.5, -46),
      place(dash(), -22, top + 0.5, -46),
      place(dash(), 22, top + 0.5, -46),
      place(cone, 60, top, -30, 0, 0.3, 0),
      face({ y: FLOOR + 25, z: 60.4, size: 1.25, mood: "worried" }),
    ),
  };
}

/** A plump heart: flattened rings along the leaf, lobes dropped below the stem, then bent forward. */
function leafBlade() {
  const rings = 26;
  const sides = 24;
  const leaf = new THREE.CylinderGeometry(1, 1, 1, sides, rings, true);
  const at = leaf.getAttribute("position");
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const wide = 22 * Math.sin(Math.PI * t ** 0.6) ** 0.8;
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const s = Math.cos(a);
      const x = s * wide;
      at.setXYZ(i * (sides + 1) + j, x, t * 46 - Math.abs(s) ** 1.5 * 13 * (1 - t) ** 2, Math.sin(a) * Math.min(2, wide * 0.4) + Math.abs(x) * 0.24 - t * t * 9);
    }
  }
  leaf.computeVertexNormals();
  return leaf;
}

function pot(color: string, rim: string, stripe?: string) {
  return group(
    solid(lathe([[0, FLOOR], [32, FLOOR], [35, -79], [43, -32], [0, -32]]), color),
    solid(lathe([[0, -34], [46, -34], [48, -31], [48, -20], [46, -17], [41, -17], [40, -23], [0, -23]]), rim),
    solid(new THREE.CylinderGeometry(40, 40, 2, 48).translate(0, -21, 0), "#5a3d33", { line: false }),
    ...(stripe ? [solid(lathe([[36.4, -74], [37.8, -66]]), stripe, { line: false })] : []),
    face({ y: -48, z: 41, bend: 41, size: 1 }),
  );
}

function pothos(): Character {
  const body = pot("#e08158", "#f09a6c");
  // End of the stem, then the leaf's lean around z, turn around y, size and colour.
  const leaves: [number, number, number, number, number, number, string][] = [
    [-24, 34, 2, 0.45, -0.3, 1.1, "#3fae74"], [28, 40, -4, -0.5, 0.35, 1.2, "#58c987"], [2, 48, -10, 0, 0, 1.15, "#3fae74"],
    [-46, 6, 8, 1.35, -0.4, 1, "#f2cc45"], [50, 8, 6, -1.3, 0.4, 1, "#58c987"], [-10, 14, 26, 0.7, -0.2, 0.8, "#6fd79a"],
    [18, 12, 28, -0.8, 0.2, 0.85, "#3fae74"], [6, 22, -34, -0.2, 3, 1, "#3fae74"],
  ];
  for (const [x, y, z, lean, turn, size, color] of leaves) {
    const vein = curve([0, 3, 2.2], [0, 14, 1.6], [0, 26, -0.6], [0, 38, -3.8]);
    const leaf = group(solid(leafBlade(), color), solid(new THREE.TubeGeometry(vein, 14, 0.8, 6), "#1f6b48", { line: false }));
    leaf.scale.setScalar(size);
    body.add(place(leaf, x, y, z, 0.18, turn, lean));
    body.add(solid(new THREE.TubeGeometry(curve([x * 0.12, -22, z * 0.2], [x * 0.45, y * 0.35 + 2, z * 0.7], [x, y + 1, z]), 16, 1.9, 8), "#2f8f5d"));
  }
  return { body, look: 0.12, base: 46 };
}

function snakeplant(): Character {
  const body = pot("#f7f3e6", "#ffffff", "#5b7fd6");
  const blades: [number, number, number, number, number][] = [
    [0, -6, 0, 1, 0], [-15, 0, 0.17, 0.86, 0.5], [16, -2, -0.2, 0.9, -0.5], [-24, 8, 0.42, 0.62, 0.3], [25, 8, -0.45, 0.66, -0.3], [4, 14, -0.08, 0.6, 0], [-6, -18, 0.1, 0.8, 0.2],
  ];
  for (const [x, z, lean, size, turn] of blades) {
    const shape = (w: number, h: number) => {
      const s = new THREE.Shape();
      s.moveTo(-w * 0.6, 0);
      s.bezierCurveTo(-w * 1.25, h * 0.4, -w * 0.9, h * 0.75, 0, h);
      s.bezierCurveTo(w * 0.9, h * 0.75, w * 1.25, h * 0.4, w * 0.6, 0);
      return s;
    };
    const cut = (w: number, h: number, depth: number) => new THREE.ExtrudeGeometry(shape(w, h), { depth, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 2, curveSegments: 18 }).translate(0, 0, -depth / 2);
    const blade = group(solid(cut(11, 106, 3), "#f4e27a"), solid(cut(7.6, 97, 5), "#3f9d70", { line: false }));
    for (let i = 0; i < 5; i++) blade.add(place(solid(box(9 - i, 2.2, 7.4, 1), "#246b50", { line: false }), 0, 18 + i * 14, 0, 0, 0, i % 2 ? 0.35 : -0.35));
    blade.scale.setScalar(size);
    body.add(place(blade, x, -24, z, 0, turn, lean));
  }
  return { body, look: 0.12, base: 46 };
}

function star(radius: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = i % 2 ? radius * 0.36 : radius;
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  const flat = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 1 }).rotateX(-Math.PI / 2);
  const at = flat.getAttribute("position");
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) - Math.hypot(at.getX(i), at.getZ(i)) ** 2 * 0.016);
  flat.computeVertexNormals();
  return flat;
}

function tomatoes(): Character {
  const tomato = (color: string, size: number, mood?: "happy") => {
    const skin = new THREE.SphereGeometry(34, 48, 32).scale(1.06, 0.9, 1.06);
    const t = group(solid(skin, color, { gloss: true }), place(solid(star(20), "#4c9a3a"), 0, 30.5, 0), place(solid(new THREE.CylinderGeometry(2, 2.6, 11, 10), "#4c9a3a"), 0, 36, 0, 0, 0, 0.2));
    if (mood) t.add(face({ y: 1, z: 35.6, bend: 36, size: 0.95 }));
    t.scale.setScalar(size);
    return t;
  };
  const lines = [0, 1, 2].map((i) => place(solid(box(i === 2 ? 14 : 24, 2.4, 1, 0.4), INK, { line: false }), i === 2 ? 42 : 47, FLOOR + 32 - i * 7, 47.6));
  return {
    look: 0.3,
    base: 80,
    body: group(
      place(solid(box(176, 44, 92, 8), "#e8f6f1"), 0, FLOOR + 22, 0),
      place(solid(box(162, 4, 78, 2), "#a9cfc4", { line: false }), 0, FLOOR + 43.4, 0),
      place(tomato("#f2503f", 0.95, "happy"), -50, FLOOR + 66, 0, 0, 0.12, 0.08),
      place(tomato("#ff6a4d", 1.08, "happy"), 2, FLOOR + 72, 6),
      place(tomato("#f2503f", 0.92, "happy"), 52, FLOOR + 65, -2, 0, -0.12, -0.1),
      place(solid(box(40, 28, 2, 1), "#fffef8"), 48, FLOOR + 24, 46),
      ...lines,
    ),
  };
}

function moka(): Character {
  const metal = (points: [number, number][]) => faceted(lathe(points, 8).rotateY(Math.PI / 8));
  const spout = new THREE.ConeGeometry(11, 24, 3).rotateZ(Math.PI / 2 + 0.35).scale(1, 1, 0.8);
  return {
    look: 0.2,
    base: 56,
    body: group(
      solid(metal([[0, FLOOR], [46, FLOOR], [48, -78], [37, -14], [0, -14]]), "#b9c8dc", { gloss: true }),
      solid(metal([[0, -15], [40, -15], [42, -12], [42, -4], [40, -1], [0, -1]]), "#7f92b5"),
      solid(metal([[0, -2], [32, -2], [45, 56], [0, 56]]), "#dbe6f2", { gloss: true }),
      place(solid(spout, "#dbe6f2"), -48, 47, 0),
      solid(metal([[0, 55], [47, 55], [47, 59], [26, 70], [0, 73]]), "#9fb1cd"),
      place(solid(new THREE.SphereGeometry(7.5, 24, 18), "#3d4f9f", { gloss: true }), 0, 79, 0),
      solid(new THREE.TubeGeometry(curve([40, 48, 0], [62, 52, 0], [74, 44, 0], [72, 22, 0], [66, 2, 0]), 32, 6.2, 12), "#3d4f9f", { gloss: true }),
      place(solid(new THREE.SphereGeometry(6.2, 16, 12), "#3d4f9f"), 66, 2, 0),
      place(solid(new THREE.CylinderGeometry(4.6, 4.6, 6, 6).rotateX(Math.PI / 2), "#ffc531"), 31, -52, 31, 0, Math.PI / 4, 0),
      place(face({ size: 1 }), 0, -46, 39.8, -0.16),
    ),
  };
}

function cardboard(): Character {
  const flap = (w: number, d: number) => solid(box(w, 3, d, 1.2), "#efc48d");
  const hinge = (part: THREE.Object3D, x: number, z: number, rx: number, rz: number) => place(group(part), x, 6, z, rx, 0, rz);
  const w = 108;
  const d = 92;
  return {
    look: 0.42,
    base: 68,
    body: group(
      place(solid(box(w, 88, d, 4), "#dba566"), 0, FLOOR + 44, 0),
      place(solid(box(w - 9, 2, d - 9, 1), "#7a4f2b", { line: false }), 0, 6.4, 0),
      hinge(place(flap(w - 2, 34), 0, 0, 17), 0, d / 2 - 1, 0.62, 0),
      hinge(place(flap(w - 2, 34), 0, 0, -17), 0, -d / 2 + 1, 0.75, 0),
      hinge(place(flap(34, d - 4), 17, 0, 0), w / 2 - 1, 0, 0, 0.35),
      hinge(place(flap(34, d - 4), -17, 0, 0), -w / 2 + 1, 0, 0, -0.35),
      place(solid(box(16, 32, 1.2, 0.5), "#f6dcae", { line: false }), 0, -12, d / 2 + 0.2),
      place(solid(box(22, 16, 1.2, 0.5), "#fffef8"), 34, FLOOR + 16, d / 2 + 0.6),
      face({ y: -51, z: d / 2 + 0.6, size: 1.2 }),
    ),
  };
}

function bananas(): Character {
  const body = new THREE.Group();
  // Each banana is a crescent hanging from the stem at the origin. The bunch fans out around it.
  const path = curve([0, 6, 0], [-13, -18, 0], [-29, -54, 0], [-28, -96, 0], [-6, -130, 0], [16, -143, 0]);
  const thick = (t: number) => (t < 0.16 ? 6 + (t / 0.16) ** 1.5 * 10 : t > 0.84 ? 5 + 12 * Math.sqrt(Math.max(0, (1 - t) / 0.16)) : 16.5 + 3 * Math.sin(((t - 0.16) / 0.68) * Math.PI));
  const banana = (lean: number, depth: number, turn: number, color: string, spots: [number, number][]) => {
    const one = group(solid(tapered(path, thick, 56, 20), color, { gloss: true }), place(solid(new THREE.SphereGeometry(5.8, 16, 12), "#6b4a1e"), 17, -143, 0));
    for (const [x, y] of spots) one.add(place(new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 8).scale(1, 1.6, 0.5), new THREE.MeshBasicMaterial({ color: "#8a5a1c" })), x, y, 17.6));
    body.add(place(one, -12, 72, depth, 0, turn, lean));
    return one;
  };
  banana(0.84, -20, -0.2, "#f2b92a", [[-26, -60], [-20, -104]]);
  banana(0.42, -3, -0.1, "#f9ca35", [[-30, -88], [-12, -118]]);
  banana(0, 14, 0, "#ffd84d", [[-20, -46], [-36, -98], [-12, -121]]).add(place(face({ size: 0.78, bend: 34 }), -27, -70, 19.6, 0, 0, 0.04));
  body.add(solid(tapered(curve([-12, 62, 0], [-13, 76, -2], [-8, 92, -4]), (t) => 12 - t * 5), "#8f6b2a"), place(solid(new THREE.SphereGeometry(6.4, 16, 12), "#6b4a1e"), -8, 92, -4));
  return { body, look: 0.1, base: 38 };
}

function can(): Character {
  const wave = new THREE.CylinderGeometry(42.6, 42.6, 34, 64, 1, true);
  const at = wave.getAttribute("position");
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + 6 * Math.sin(2 * Math.atan2(at.getX(i), at.getZ(i))));
  wave.computeVertexNormals();
  return {
    look: 0.3,
    base: 46,
    body: group(
      solid(lathe([[0, FLOOR + 4], [28, FLOOR + 4], [32, FLOOR], [36, FLOOR + 2], [42, FLOOR + 13], [42, 52], [34, 66], [34, 70], [31, 70], [30, 65], [0, 65]]), "#dfe6ee", { gloss: true }),
      solid(lathe([[42.4, FLOOR + 14], [42.4, 51]]), "#58c4dc", { line: false, gloss: true }),
      place(solid(wave, "#ffd84d", { line: false }), 0, -44, 0),
      place(solid(new THREE.TorusGeometry(8, 2.2, 8, 24).rotateX(Math.PI / 2).scale(1, 1, 1.25), "#b4bfcc"), 0, 68, 6),
      place(solid(new THREE.CylinderGeometry(3, 3, 3, 16), "#8b98a8", { line: false }), 0, 68, -4),
      face({ y: 6, z: 42.8, bend: 42.8, size: 1.1 }),
    ),
  };
}

/** A pitted shard of green glass: a stretched ball of flat facets, each corner nudged by a fixed amount. */
function moldavite(): Character {
  const gem = new THREE.IcosahedronGeometry(50, 1);
  const at = gem.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const nudge = 1 + 0.13 * Math.sin(x * 0.31 + y * 0.17) * Math.cos(z * 0.23 - y * 0.11);
    at.setXYZ(i, x * nudge * 0.92, y * nudge * 1.55, z * nudge * 0.72);
  }
  gem.computeVertexNormals();
  gem.computeBoundingBox();
  const spark = (size: number) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 ? size * 0.3 : size;
      s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    return new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: "#fff3b0", side: THREE.DoubleSide }));
  };
  return {
    look: 0.1,
    base: 34,
    body: group(
      place(solid(gem, "#4fc27c", { gloss: true }), 0, FLOOR - gem.boundingBox!.min.y, 0, 0, 0, -0.08),
      face({ y: -2, z: 37, size: 1.05 }),
      place(spark(13), 62, 56, 6),
      place(spark(8), -60, 24, 10),
      place(spark(7), 56, -38, 12),
    ),
  };
}

function cone(): Character {
  const wall = (y: number) => 45 - ((y + 72) / 150) * 36;
  const band = (from: number, to: number) => solid(lathe([[wall(from) + 0.7, from], [wall(to) + 0.7, to]]), "#fffaf0", { line: false });
  return {
    look: 0.24,
    base: 64,
    body: group(
      place(solid(box(116, 12, 116, 5), "#e25f22"), 0, FLOOR + 6, 0),
      solid(lathe([[45, -72], [9, 78], [6, 82], [0, 82]]), "#ff8a3c", { gloss: true }),
      band(-62, -50),
      band(16, 42),
      place(face({ size: 1, bend: 34 }), 0, -18, wall(-18) + 1.4, -0.23),
    ),
  };
}

function bulb(): Character {
  const glass = new THREE.SplineCurve([[17, -34], [20, -22], [33, 0], [45, 24], [46, 42], [36, 66], [18, 80], [0, 84]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(40).map((p): [number, number] => [Math.max(0, p.x), p.y]);
  const thread = [0, 1, 2].map((i) => place(solid(new THREE.TorusGeometry(17.5, 3, 8, 40).rotateX(Math.PI / 2), "#a9b4c4"), 0, -44 - i * 10, 0));
  return {
    look: 0.12,
    base: 30,
    body: group(
      solid(lathe(glass), "#ffe27a", { gloss: true }),
      solid(lathe([[0, FLOOR], [8, FLOOR], [16, FLOOR + 10], [17, -34], [0, -34]]), "#8f9bad"),
      ...thread,
      face({ y: 32, z: 46.6, bend: 46.6, size: 1.2 }),
    ),
  };
}

export const CAST: Record<ModelId, () => Character> = { bottle, pothole, pothos, tomatoes, moka, box: cardboard, snakeplant, bananas, can, moldavite, cone, bulb };
