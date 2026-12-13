import type { BoardObject, Viewport } from "../types/board";
import { ZOOM_MAX, ZOOM_MIN } from "./constants";

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const INITIAL_VIEWPORT: Viewport = { x: 0, y: 0, zoom: 1 };

/** `local` is relative to the canvas element's top-left. */
export function localToWorld(local: { x: number; y: number }, vp: Viewport) {
  return { x: (local.x - vp.x) / vp.zoom, y: (local.y - vp.y) / vp.zoom };
}

/** Zoom keeping the world point under `anchor` (canvas-local px) fixed on screen. */
export function zoomAt(vp: Viewport, nextZoom: number, anchor: { x: number; y: number }): Viewport {
  const zoom = clamp(nextZoom, ZOOM_MIN, ZOOM_MAX);
  const ratio = zoom / vp.zoom;
  return {
    zoom,
    x: anchor.x - (anchor.x - vp.x) * ratio,
    y: anchor.y - (anchor.y - vp.y) * ratio,
  };
}

/** Viewport that frames every object with padding; falls back to the origin when empty. */
export function fitToObjects(
  objects: BoardObject[],
  size: { w: number; h: number },
  padding = 96,
): Viewport {
  if (objects.length === 0) return { x: size.w / 2, y: size.h / 2, zoom: 1 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const o of objects) {
    minX = Math.min(minX, o.x);
    minY = Math.min(minY, o.y);
    maxX = Math.max(maxX, o.x + o.w);
    maxY = Math.max(maxY, o.y + o.h);
  }
  const bw = Math.max(maxX - minX, 1);
  const bh = Math.max(maxY - minY, 1);
  const zoom = clamp(
    Math.min((size.w - padding * 2) / bw, (size.h - padding * 2) / bh, 1.25),
    ZOOM_MIN,
    ZOOM_MAX,
  );
  return {
    zoom,
    x: size.w / 2 - ((minX + maxX) / 2) * zoom,
    y: size.h / 2 - ((minY + maxY) / 2) * zoom,
  };
}
