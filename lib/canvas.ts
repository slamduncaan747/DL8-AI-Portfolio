/**
 * Sizes a canvas to its box in device pixels and scales its context to match.
 * `most` limits the pixels drawn per frame: past about two million a sharper
 * canvas costs smoothness and is hard to see.
 */
export function fitCanvas(el: HTMLCanvasElement, ctx: CanvasRenderingContext2D, most = 2.2e6) {
  const w = Math.max(1, el.clientWidth);
  const h = Math.max(1, el.clientHeight);
  const dpr = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(most / (w * h))));
  el.width = Math.round(w * dpr);
  el.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h, dpr };
}
