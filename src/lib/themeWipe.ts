import { readToken } from "./theme";

// Pixel wave for light/dark switches. The old background is covered in square
// "pixels" that disappear outward from the point you clicked, so the new theme
// spreads from the toggle instead of changing all at once.

const TILE = 28; // css px per pixel
const SPREAD_MS = 750; // time for the wave to reach the farthest corner
const FADE_MS = 180; // how long each pixel takes to go

export type Point = { x: number; y: number };

/** Centre of an element, in viewport coordinates. */
export function centerOf(el: Element): Point {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/**
 * Runs `apply` (the theme change) under a pixel wave that starts at `origin`.
 * Reduced motion gets the plain switch.
 */
export function wipeTheme(origin: Point, apply: () => void) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }

  // a second click mid-wave replaces the first wave
  document.querySelectorAll("[data-theme-wipe]").forEach((n) => n.remove());

  const oldColor = readToken("--color-bg") || "#ddebfa";
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const canvas = document.createElement("canvas");
  canvas.setAttribute("data-theme-wipe", "");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:90;pointer-events:none`;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    apply();
    return;
  }
  ctx.scale(dpr, dpr);

  const cols = Math.ceil(w / TILE);
  const rows = Math.ceil(h / TILE);
  const far = Math.hypot(Math.max(origin.x, w - origin.x), Math.max(origin.y, h - origin.y));
  const tiles: { x: number; y: number; delay: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const d = Math.hypot(c * TILE + TILE / 2 - origin.x, r * TILE + TILE / 2 - origin.y);
      tiles.push({ x: c * TILE, y: r * TILE, delay: (d / far) * SPREAD_MS });
    }
  }

  // cover the page in the old colour, then switch the theme underneath it
  ctx.fillStyle = oldColor;
  ctx.fillRect(0, 0, w, h);
  document.body.appendChild(canvas);
  apply();

  const start = performance.now();
  const total = SPREAD_MS + FADE_MS;

  const step = (now: number) => {
    const t = now - start;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = oldColor;
    for (const tile of tiles) {
      const life = t - tile.delay;
      if (life >= FADE_MS) continue;
      ctx.globalAlpha = life < 0 ? 1 : 1 - life / FADE_MS;
      ctx.fillRect(tile.x, tile.y, TILE + 1, TILE + 1); // +1 hides hairline seams
    }
    ctx.globalAlpha = 1;
    if (t < total && canvas.isConnected) requestAnimationFrame(step);
    else canvas.remove();
  };
  requestAnimationFrame(step);
}
