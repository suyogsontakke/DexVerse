import * as THREE from "three";

export const INK = "#1c1826";

const ramp = new THREE.DataTexture(new Uint8Array([120, 205, 255]), 3, 1, THREE.RedFormat);
ramp.needsUpdate = true;

/** Marks the outline shell of a part. `fuse` swells it and gives it the real material. */
const shell = new THREE.MeshBasicMaterial({ color: INK });
const LINE = 1.7;

/** Three flat steps of cel shading. Shiny parts get the hard-edged white highlight anime artists paint. */
const toonPaint = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide });
toonPaint.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nattribute float gloss;\nvarying float vGloss;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGloss = gloss;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float vGloss;")
    .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, vec3(1.), vGloss * .85 * smoothstep(.955, .962, dot(normal, normalize(vec3(-.5, .5, .72)))));\n#include <opaque_fragment>");
};
const linePaint = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const flatPaint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });

type Bucket = { position: number[]; normal: number[]; color: number[]; gloss: number[]; index: number[] };
const bucket = (): Bucket => ({ position: [], normal: [], color: [], gloss: [], index: [] });

function pour(into: Bucket, mesh: THREE.Mesh, matrix: THREE.Matrix4) {
  const { position, normal } = mesh.geometry.attributes;
  const material = mesh.material as THREE.MeshBasicMaterial;
  const swell = material === shell ? LINE : 0;
  const turn = new THREE.Matrix3().getNormalMatrix(matrix);
  const start = into.position.length / 3;
  const at = new THREE.Vector3();
  const out = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    out.fromBufferAttribute(normal, i).normalize();
    at.fromBufferAttribute(position, i).addScaledVector(out, swell).applyMatrix4(matrix);
    out.applyMatrix3(turn).normalize();
    into.position.push(at.x, at.y, at.z);
    into.normal.push(out.x, out.y, out.z);
    into.color.push(material.color.r, material.color.g, material.color.b);
    into.gloss.push(material.userData.gloss ? 1 : 0);
  }
  const { index } = mesh.geometry;
  // A mirrored part has its triangles inside out.
  const order = matrix.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
  for (let i = 0; i < (index?.count ?? position.count); i += 3) for (const j of order) into.index.push(start + (index ? index.getX(i + j) : i + j));
}

function cast({ position, normal, color, gloss, index }: Bucket, material: THREE.Material) {
  const geometry = new THREE.BufferGeometry().setIndex(index);
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  geometry.setAttribute("gloss", new THREE.Float32BufferAttribute(gloss, 1));
  return new THREE.Mesh(geometry, material);
}

/**
 * Melts a model of up to a hundred meshes into three, plus the eyes, which blink. Phones spend their time on the
 * number of meshes, not on the triangles. The materials are shared, so only dispose of the geometry.
 */
export function fuse(model: THREE.Group) {
  model.updateMatrixWorld(true);
  const [toon, line, flat] = [bucket(), bucket(), bucket()];
  const body = new THREE.Group();
  const eyes: THREE.Object3D[] = [];
  const visit = (object: THREE.Object3D) => {
    for (const eye of (object.userData.eyes ?? []) as THREE.Object3D[]) {
      const own = bucket();
      const back = eye.matrixWorld.clone().invert();
      eye.traverse((o) => { if (o instanceof THREE.Mesh) pour(own, o, back.clone().multiply(o.matrixWorld)); });
      const socket = new THREE.Group();
      eye.matrixWorld.decompose(socket.position, socket.quaternion, socket.scale);
      const ball = cast(own, flatPaint);
      body.add(socket.add(ball));
      eyes.push(ball);
      eye.removeFromParent();
    }
    if (object instanceof THREE.Mesh) pour(object.material === shell ? line : object.material instanceof THREE.MeshToonMaterial ? toon : flat, object, object.matrixWorld);
    for (const child of [...object.children]) visit(child);
  };
  visit(model);
  body.add(cast(toon, toonPaint), cast(line, linePaint), cast(flat, flatPaint));
  return { body, eyes };
}

/** Only carries the colour and shine of a part until `fuse`. */
function toon(color: string, gloss: boolean) {
  const material = new THREE.MeshToonMaterial({ color });
  material.userData.gloss = gloss;
  return material;
}

/** The same surface with one shared, averaged normal per corner. Several times faster than three's mergeVertices. */
function welded(geometry: THREE.BufferGeometry) {
  const from = geometry.getAttribute("position").array;
  const seen = new Map<number, number>();
  const points: number[] = [];
  const at = new Uint32Array(from.length / 3);
  for (let i = 0; i < at.length; i++) {
    const [x, y, z] = [from[i * 3], from[i * 3 + 1], from[i * 3 + 2]];
    const key = (Math.round(x * 50) + 50_000) * 1e10 + (Math.round(y * 50) + 50_000) * 1e5 + Math.round(z * 50) + 50_000;
    let same = seen.get(key);
    if (same === undefined) {
      same = points.length / 3;
      seen.set(key, same);
      points.push(x, y, z);
    }
    at[i] = same;
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  hull.setIndex(new THREE.BufferAttribute(geometry.index ? new Uint32Array(geometry.index.array).map((i) => at[i]) : at, 1));
  hull.computeVertexNormals();
  return hull;
}

type Options = { gloss?: boolean; line?: boolean };

/** A toon mesh with its ink outline: the same shape, inside out and slightly fatter. */
export function solid(geometry: THREE.BufferGeometry, color: string, { gloss = false, line = true }: Options = {}) {
  const mesh = new THREE.Mesh(geometry, toon(color, gloss));
  if (line) {
    // Shared normals at hard corners, or the outline would split open there.
    mesh.add(new THREE.Mesh(welded(geometry), shell));
  }
  return mesh;
}

export const place = <T extends THREE.Object3D>(object: T, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  object.position.set(x, y, z);
  object.rotation.set(rx, ry, rz);
  return object;
};

export const lathe = (points: [number, number][], segments = 64) =>
  new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);

/** Flat facets, for the octagonal moka pot. */
export function faceted(geometry: THREE.BufferGeometry) {
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** A tube whose thickness changes along its length, such as a banana. */
export function tapered(curve: THREE.Curve<THREE.Vector3>, radius: (t: number) => number, rings = 40, sides = 14) {
  const tube = new THREE.TubeGeometry(curve, rings, 1, sides);
  const at = tube.getAttribute("position");
  const centre = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    curve.getPointAt(i / rings, centre);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      const r = radius(i / rings);
      at.setXYZ(k, centre.x + (at.getX(k) - centre.x) * r, centre.y + (at.getY(k) - centre.y) * r, centre.z + (at.getZ(k) - centre.z) * r);
    }
  }
  tube.computeVertexNormals();
  return tube;
}

/** A simple face on the +z side of a body. `bend` is the body's radius, so the eyes sit on its curve. */
export function face({ y = 0, z = 0, size = 1, bend = 0, mood = "happy", light = false }: { y?: number; z?: number; size?: number; bend?: number; mood?: "happy" | "worried"; light?: boolean }) {
  const group = new THREE.Group();
  const depth = (x: number) => (bend ? Math.sqrt(bend * bend - x * x) - bend : 0);
  // On a dark body the drawing is inverted, or it would vanish.
  const ink = new THREE.MeshBasicMaterial({ color: light ? "#fff3e2" : INK });
  const white = new THREE.MeshBasicMaterial({ color: light ? INK : "#ffffff" });
  const pink = new THREE.MeshBasicMaterial({ color: "#f58fa0" });
  const eyes: THREE.Object3D[] = [];
  for (const side of [-1, 1]) {
    const x = side * 11 * size;
    const eye = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), ink);
    ball.scale.set(3.7 * size, 5 * size, 1.8 * size);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(1.45 * size, 12, 10), white);
    glint.position.set(-1.1 * size, 1.9 * size, 1.4 * size);
    eye.add(ball, glint);
    eye.position.set(x, 0, depth(x));
    eyes.push(eye);
    const cx = side * 18.5 * size;
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(3.4 * size, 24), pink);
    cheek.position.set(cx, -6.5 * size, depth(cx) + 0.9);
    cheek.rotation.y = bend ? Math.asin(cx / bend) : 0;
    group.add(eye, cheek);
    if (mood === "worried") group.add(place(new THREE.Mesh(new THREE.CapsuleGeometry(0.8 * size, 5 * size, 4, 8), ink), x, 9 * size, depth(x) + 1, 0, 0, side * 1.15));
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(4 * size, 0.95 * size, 8, 20, Math.PI), ink);
  mouth.position.set(0, (mood === "happy" ? -4 : -9) * size, 0.8);
  if (mood === "happy") mouth.rotation.z = Math.PI;
  group.add(mouth);
  group.position.set(0, y, z);
  group.userData.eyes = eyes;
  return group;
}
