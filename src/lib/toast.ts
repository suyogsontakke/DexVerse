export type ToastKind = "info" | "xp" | "error";
export type ToastDetail = { message: string; kind: ToastKind; news: string[] };

export function toast(message: string, kind: ToastKind = "info", news: string[] = []) {
  window.dispatchEvent(new CustomEvent<ToastDetail>("dex-toast", { detail: { message, kind, news } }));
}
