import { openStudio, type Order } from "./stage";

const page = self as unknown as { postMessage(message: unknown, transfer?: Transferable[]): void; onmessage: ((e: MessageEvent<Order>) => void) | null };
const post = openStudio((message, transfer) => page.postMessage(message, transfer), () => new OffscreenCanvas(1, 1));
page.onmessage = (e) => post(e.data);

// Some browsers have workers and offscreen canvases, but no 3D in them. The page then does the work itself.
let able = false;
try {
  able = Boolean(new OffscreenCanvas(1, 1).getContext("webgl2"));
} catch {}
page.postMessage({ able });
