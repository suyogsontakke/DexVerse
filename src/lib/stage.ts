import * as THREE from "three";
import { CAST, type Character } from "./cast";
import type { ModelId } from "./models";
import type { Recipe } from "./recipe";
import { sculpt } from "./sculpt";
import { fuse } from "./toon";

/** A hand-made character, or the recipe of a scanned find. */
export type Subject = ModelId | Recipe;

/** What the page asks for. `shade` is the colour of the ground shadow: the ink of the surface it falls on. */
export type Order =
  | { type: "picture"; id: number; subject: Subject; width: number; height: number; yaw: number; shade: string }
  | { type: "stage"; canvas: HTMLCanvasElement | OffscreenCanvas }
  | { type: "show"; id: number; subject: Subject; width: number; height: number; shade: string; still: boolean }
  | { type: "size"; width: number; height: number }
  | { type: "visible"; visible: boolean }
  | { type: "turn"; yaw: number; held: boolean }
  | { type: "glance"; yaw: number; pitch: number }
  | { type: "hop" };
export type Reply = { type: "picture"; id: number; bitmap: ImageBitmap | null } | { type: "shown"; id: number };

type Pose = { yaw: number; pitch: number; /** 0 to 1 through one squash-and-stretch hop. */ hop: number; zoom: number; shade: string };
type Actor = Character & { eyes: THREE.Object3D[] };

const VIEW = 226;
const FOV = 22;
const MAX_ACTORS = 16;
const TURN = Math.PI * 2;
const HOP_MS = 620;
const INTRO_MS = 1500;
/** Longest step one frame may take, so a late frame continues the movement instead of jumping ahead. */
const MAX_STEP = 50;

function open(canvas: HTMLCanvasElement | OffscreenCanvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight("#fff6e6", 2.5);
  sun.position.set(-130, 210, 240);
  scene.add(sun, new THREE.HemisphereLight("#ffffff", "#8f7fd0", 1.5));
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2 }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 100, 2000);
  return { canvas, renderer, scene, shadow, camera, cast: new Map<string, Actor>(), width: 0, height: 0 };
}
type Stage = ReturnType<typeof open>;

/** Recipes arrive as fresh copies, so they are told apart by content. */
const keyOf = (subject: Subject) => (typeof subject === "string" ? subject : JSON.stringify(subject));

function hire(stage: Stage, subject: Subject) {
  const key = keyOf(subject);
  let actor = stage.cast.get(key);
  if (!actor) {
    const made = typeof subject === "string" ? CAST[subject]() : sculpt(subject);
    actor = { ...made, ...fuse(made.body) };
    stage.scene.add(actor.body);
  }
  // The map keeps its order of use, so the first entry is the one unseen for longest.
  stage.cast.delete(key);
  stage.cast.set(key, actor);
  if (stage.cast.size > MAX_ACTORS) {
    const [oldest, { body }] = stage.cast.entries().next().value!;
    stage.cast.delete(oldest);
    stage.scene.remove(body);
    body.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  }
  for (const other of stage.cast.values()) other.body.visible = other === actor;
  return actor;
}

function grow(stage: Stage, width: number, height: number) {
  if (width === stage.width && height === stage.height) return;
  stage.width = width;
  stage.height = height;
  stage.renderer.setSize(width, height, false);
}

function render(stage: Stage, width: number, height: number, actor: Actor, pose: Pose) {
  const { renderer, scene, camera, shadow } = stage;
  const jump = Math.sin(pose.hop * Math.PI);
  const squash = Math.sin(pose.hop * Math.PI * 2) * 0.07;
  actor.body.rotation.y = pose.yaw;
  actor.body.scale.set(1 - squash, 1 + squash, 1 - squash);
  actor.body.position.y = jump * 12;
  const blink = pose.hop > 0.1 && pose.hop < 0.4 ? 0.12 : 1;
  for (const eye of actor.eyes) eye.scale.y = blink;
  shadow.material.color.set(pose.shade);
  shadow.position.y = (actor.floor ?? -82) - 1;
  shadow.scale.setScalar(actor.base * (1 - jump * 0.18));

  const aspect = width / height;
  camera.aspect = aspect;
  const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const distance = VIEW / pose.zoom / 2 / half / Math.min(1, aspect);
  const look = actor.look + pose.pitch;
  camera.position.set(0, Math.sin(look) * distance, Math.cos(look) * distance);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  renderer.setViewport(0, 0, width, height);
  renderer.setScissor(0, 0, width, height);
  renderer.setScissorTest(true);
  renderer.render(scene, camera);
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * All the 3D of the app behind one mailbox: still pictures, and the one model on a page that moves. It normally runs in
 * a worker, so building a model never holds up a scroll, and a busy page never holds up a turning model.
 */
export function openStudio(reply: (message: Reply, transfer: Transferable[]) => void, darkroom: () => HTMLCanvasElement | OffscreenCanvas) {
  let still: Stage | undefined;
  let main: Stage | undefined;
  let actor: Actor | undefined;
  const now = { yaw: 0, pitch: 0 };
  const glance = { yaw: 0, pitch: 0 };
  let goal = 0;
  let size = { width: 0, height: 0 };
  let sharpness = 1;
  let shade = "";
  let calm = false;
  let held = false;
  let visible = false;
  let intro = INTRO_MS;
  let hop = HOP_MS;
  let raf = 0;
  let last = 0;
  let pace = 16;
  let frames = 0;
  let showing = 0;

  function draw() {
    if (!main || !actor || !size.width || !size.height || main.renderer.getContext().isContextLost()) return;
    const [width, height] = [Math.round(size.width * sharpness), Math.round(size.height * sharpness)];
    grow(main, width, height);
    // One full turn back at the start, so it begins and ends on the same view as the still picture.
    const spin = (easeInOut(intro / INTRO_MS) - 1) * TURN;
    render(main, width, height, actor, { yaw: now.yaw + spin, pitch: now.pitch, hop: hop < HOP_MS ? hop / HOP_MS : 0, zoom: 0.86, shade });
  }
  function tick(time: number) {
    raf = 0;
    const gap = last ? time - last : 16;
    const step = Math.min(MAX_STEP, gap);
    last = time;
    if (gap < 250) pace += (gap - pace) * 0.1;
    // Once, and only below 25 frames a second: phones saving battery run at a steady 30, which less detail can't improve.
    if (++frames > 20 && pace > 40 && sharpness === 1) sharpness = 0.6;
    intro = Math.min(INTRO_MS, intro + step);
    hop = Math.min(HOP_MS, hop + step);
    const yaw = goal + glance.yaw;
    const ease = calm ? 1 : 1 - Math.exp(-step / (held ? 45 : 190));
    now.yaw += (yaw - now.yaw) * ease;
    now.pitch += (glance.pitch - now.pitch) * ease;
    draw();
    if (visible && (intro < INTRO_MS || hop < HOP_MS || Math.abs(yaw - now.yaw) + Math.abs(glance.pitch - now.pitch) > 0.002)) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (raf || !visible || !actor) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  async function show(order: Extract<Order, { type: "show" }>) {
    if (!main) return;
    showing = order.id;
    cancelAnimationFrame(raf);
    raf = 0;
    visible = false;
    actor = hire(main, order.subject);
    now.yaw = now.pitch = glance.yaw = glance.pitch = goal = 0;
    ({ shade, still: calm } = order);
    size = order;
    intro = INTRO_MS;
    hop = HOP_MS;
    await main.renderer.compileAsync(main.scene, main.camera);
    if (showing !== order.id) return;
    draw();
    // The page swaps its still picture for the canvas once this first drawing is really on screen.
    requestAnimationFrame(() => {
      if (showing !== order.id) return;
      draw();
      requestAnimationFrame(() => {
        if (showing !== order.id) return;
        reply({ type: "shown", id: order.id }, []);
        if (!calm) intro = 0;
        wake();
      });
    });
  }

  async function picture(order: Extract<Order, { type: "picture" }>, tries = 0) {
    // Building something new would cost the moving model a few frames, so it waits for a pause.
    if (raf && tries < 20 && !still?.cast.has(keyOf(order.subject))) return void setTimeout(picture, 100, order, tries + 1);
    let bitmap: ImageBitmap | null = null;
    try {
      still ??= open(darkroom());
      const { width, height, yaw } = order;
      const model = hire(still, order.subject);
      grow(still, Math.max(width, still.width), Math.max(height, still.height));
      render(still, width, height, model, { yaw, pitch: 0, hop: 0, zoom: 1, shade: order.shade });
      // WebGL's origin is the bottom left corner.
      if (!still.renderer.getContext().isContextLost()) bitmap = await createImageBitmap(still.canvas, 0, still.height - height, width, height);
    } catch {
      // The page keeps its still picture.
    }
    reply({ type: "picture", id: order.id, bitmap }, bitmap ? [bitmap] : []);
  }

  return (order: Order) => {
    switch (order.type) {
      case "picture": return void picture(order);
      case "stage":
        main = open(order.canvas);
        // Phones may take the graphics away from a page in the background.
        order.canvas.addEventListener("webglcontextrestored", () => draw());
        return;
      case "show": return void show(order);
      case "size":
        size = order;
        if (!raf) draw();
        return;
      case "visible":
        visible = order.visible;
        return wake();
      case "turn":
        goal += order.yaw;
        held = order.held;
        return wake();
      case "glance":
        glance.yaw = order.yaw;
        glance.pitch = order.pitch;
        held = false;
        return wake();
      case "hop":
        if (calm || hop < HOP_MS || intro < INTRO_MS) return;
        hop = 0;
        return wake();
    }
  };
}
