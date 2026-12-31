import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Character } from "./cast";
import type { Part, Recipe } from "./recipe";
import { face, lathe, solid, tapered } from "./toon";

const FLOOR = -82;
const REACH = 164;

/** Rounds corners by cutting them twice. Unlike a spline it never bulges past the points it was given. */
function soften(points: number[][], closed: boolean) {
  let line = points;
  for (let pass = 0; pass < 2; pass++) {
    const next: number[][] = closed ? [] : [line[0]];
    for (let i = 0; i < line.length - (closed ? 0 : 1); i++) {
      const a = line[i];
      const b = line[(i + 1) % line.length];
      const cut = (t: number) => a.map((n, k) => n + ((b[k] ?? 0) - n) * t);
      next.push(cut(0.22), cut(0.78));
    }
    if (!closed) next.push(line[line.length - 1]);
    line = next;
  }
  return line;
}

function geometry({ shape, size: [w, h, d], points, round, taper }: Part): THREE.BufferGeometry {
  switch (shape) {
    case "box":
      return new RoundedBoxGeometry(w, h, d, 3, Math.max(Math.min(1.5, Math.min(w, h, d) * 0.2), (round * Math.min(w, h, d)) / 2.02));
    case "ball":
      return new THREE.SphereGeometry(0.5, 28, 18).scale(w, h, d);
    case "ring":
      return new THREE.TorusGeometry(0.5, Math.min(0.24, d / Math.max(w, h) / 2), 12, 36).scale(w, h, Math.max(w, h));
    case "cylinder": {
      const top = (w / 2) * taper;
      const edge = Math.min(h * 0.25, w * 0.08, 5);
      const cut = Math.min(edge, top);
      return lathe([[0, -h / 2], [w / 2 - edge, -h / 2], [w / 2, -h / 2 + edge], [top, h / 2 - cut], [top - cut, h / 2], [0, h / 2]], 36).scale(1, 1, d / w);
    }
    case "lathe": {
      const profile = points.map(([r, y]) => [Math.abs(r), y]);
      if (profile[0][1] > profile[profile.length - 1][1]) profile.reverse();
      return lathe(soften(profile, false) as [number, number][], 36);
    }
    case "tube": {
      const path = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      // Closes to a rounded tip at both ends.
      return tapered(path, (t) => ((w + (h - w) * t) / 2) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, Math.abs(t * 2 - 1) - 0.94) / 0.06)), 36, 10);
    }
    case "slab": {
      const outline = new THREE.Shape(soften(points, true).map(([x, y]) => new THREE.Vector2(x, y)));
      const bevel = Math.min(3, d * 0.3);
      return new THREE.ExtrudeGeometry(outline, { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3 }).translate(0, 0, bevel - d / 2);
    }
  }
}

const flip = (p: Part): Part => ({
  ...p,
  at: [-p.at[0], p.at[1], p.at[2]],
  turn: [p.turn[0], -p.turn[1], -p.turn[2]],
  points: p.shape === "lathe" ? p.points : p.points.map(([x, ...rest]) => [-x, ...rest]),
});

/** Builds a recipe, then scales it to the same stage every hand-made character stands on. */
export function sculpt({ parts, faceY, faceSize }: Recipe): Character {
  const pieces = parts.flatMap((p) => (p.mirror ? [p, flip(p)] : [p])).map((p) => {
    const [rx, ry, rz] = p.turn.map(THREE.MathUtils.degToRad);
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(...p.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    return { p, shape: geometry(p).applyMatrix4(matrix) };
  });

  const bounds = new THREE.Box3();
  for (const { shape } of pieces) {
    shape.computeBoundingBox();
    bounds.union(shape.boundingBox!);
  }
  const size = bounds.getSize(new THREE.Vector3());
  const middle = bounds.getCenter(new THREE.Vector3());
  const scale = REACH / Math.max(size.x, size.y, size.z * 0.9, 1);
  // Low, wide things sit in the middle of the frame rather than along its bottom edge.
  const floor = FLOOR + Math.max(0, (REACH - size.y * scale) * 0.3);
  const fit = new THREE.Matrix4().makeScale(scale, scale, scale).multiply(new THREE.Matrix4().makeTranslation(-middle.x, -bounds.min.y, -middle.z));
  fit.premultiply(new THREE.Matrix4().makeTranslation(0, floor, 0));

  const body = new THREE.Group();
  for (const { p, shape } of pieces) {
    shape.applyMatrix4(fit);
    // Ink around a sliver would swallow it.
    const thin = Math.min(...(p.shape === "tube" ? p.size.slice(0, 2) : p.shape === "lathe" ? [9] : p.size)) * scale < 4;
    body.add(solid(shape, p.color, { gloss: p.shiny, line: !thin }));
  }

  // Finds the front surface of the biggest part at eye level, and how strongly it curves away under the eyes.
  body.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const hit = (x: number, at: number) => {
    ray.set(new THREE.Vector3(x, at, 500), new THREE.Vector3(0, 0, -1));
    return ray.intersectObjects(body.children, false)[0];
  };
  const area = (box: THREE.Box3) => (box.max.x - box.min.x) * (box.max.y - box.min.y);
  const main = pieces.map(({ shape }) => (shape.computeBoundingBox(), shape.boundingBox!)).reduce((a, b) => (area(b) > area(a) ? b : a));
  const centre = (main.min.x + main.max.x) / 2;
  const wide = THREE.MathUtils.clamp(faceSize * scale, 0.65, Math.max(0.65, Math.min(1.3, (main.max.x - main.min.x) / 46)));
  const eye = 13 * wide;
  const level = (t: number) => main.min.y + (main.max.y - main.min.y) * t;
  // The level Gemini asked for comes first, then a few that usually work.
  const heights = [new THREE.Vector3(0, faceY, 0).applyMatrix4(fit).y, level(0.45), level(0.6), level(0.3), level(0.75), level(0.2), level(0.85)];
  search: for (const x of faceSize ? [centre, centre - eye, centre + eye] : []) {
    for (const at of heights) {
      const nose = hit(x, at);
      if (!nose) continue;
      // Eyes, forehead and chin must all land on the same part, or the face would sit on a button or an edge.
      const around = [[-eye, 0], [eye, 0], [0, -7 * wide], [0, 6 * wide], [-eye, -6 * wide], [eye, -6 * wide]].map(([dx, dy]) => hit(x + dx, at + dy));
      if (around.some((h) => h?.object !== nose.object || Math.abs(h.point.z - nose.point.z) > eye * 0.7)) continue;
      const z = nose.point.z;
      const sag = Math.max(0, z - (around[0].point.z + around[1].point.z) / 2);
      const { color } = (nose.object as THREE.Mesh<THREE.BufferGeometry, THREE.MeshToonMaterial>).material;
      const light = color.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l < 0.32;
      const smile = face({ light, y: at, z: z + 0.6, size: wide, bend: sag > 0.4 ? Math.max(20 * wide, (eye * eye + sag * sag) / (2 * sag)) : 0 });
      smile.position.x = x;
      body.add(smile);
      break search;
    }
  }
  return { body, look: size.y < Math.max(size.x, size.z) * 0.45 ? 0.45 : 0.2, base: (Math.max(size.x, size.z) * scale) / 2 * 0.96, floor };
}
