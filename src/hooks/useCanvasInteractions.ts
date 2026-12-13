"use client";

import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { bringToFront, commitObject, createObject, patchObject, sendCursor } from "../lib/actions";
import { DEFAULT_SIZE, MAX_SIZE, MIN_SIZE } from "../lib/constants";
import { clamp, localToWorld, zoomAt } from "../lib/geometry";
import { holdObject, releaseObject, useBoardStore } from "../lib/store/board-store";
import { useRoomStore } from "../lib/store/room-store";

type Handle = "nw" | "ne" | "sw" | "se";
type Rect = { x: number; y: number; w: number; h: number };

type Interaction =
  | { type: "pan"; pointerId: number; sx: number; sy: number; vx: number; vy: number }
  | { type: "drag"; pointerId: number; id: string; dx: number; dy: number }
  | {
      type: "resize";
      pointerId: number;
      id: string;
      handle: Handle;
      origin: Rect;
      start: { x: number; y: number };
      sx: number;
      sy: number;
      moved: boolean;
      /** Created by dragging with the rectangle tool; a plain click falls back to default size. */
      drawn: boolean;
    }
  | null;

const DOUBLE_MS = 350;

/**
 * All pointer logic for the canvas lives here, as one set of handlers on the container
 * (objects are found with data-* attributes). That keeps the per-object components dumb
 * and avoids attaching hundreds of listeners.
 */
export function useCanvasInteractions(containerRef: RefObject<HTMLDivElement>) {
  const interaction = useRef<Interaction>(null);
  const lastObjectDown = useRef<{ id: string; t: number } | null>(null);
  const lastEmptyDown = useRef<{ t: number; x: number; y: number } | null>(null);

  const toWorld = useCallback(
    (clientX: number, clientY: number) => {
      const r = containerRef.current!.getBoundingClientRect();
      return localToWorld({ x: clientX - r.left, y: clientY - r.top }, useBoardStore.getState().viewport);
    },
    [containerRef],
  );

  // Marks the container while a drag/resize is active so CSS can drop the remote-motion
  // smoothing transition (it would make your own dragging feel laggy).
  const setInteracting = useCallback(
    (on: boolean) => containerRef.current?.setAttribute("data-interacting", on ? "true" : "false"),
    [containerRef],
  );

  const restingCursor = () => (useBoardStore.getState().tool === "select" ? "default" : "crosshair");

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button === 2) return;
      const target = e.target as Element;
      if (target.closest("textarea, [data-ui]")) return;
      const el = containerRef.current;
      if (!el) return;

      const board = useBoardStore.getState();
      const online = useRoomStore.getState().status === "connected";
      const world = toWorld(e.clientX, e.clientY);

      const startPan = () => {
        interaction.current = {
          type: "pan",
          pointerId: e.pointerId,
          sx: e.clientX,
          sy: e.clientY,
          vx: board.viewport.x,
          vy: board.viewport.y,
        };
        el.setPointerCapture(e.pointerId);
        el.style.cursor = "grabbing";
      };

      const dropSticky = () => {
        const size = DEFAULT_SIZE.sticky;
        const note = createObject("sticky", { x: world.x - size.w / 2, y: world.y - size.h / 2 });
        board.setTool("select");
        if (note) {
          board.select(note.id);
          board.setEditing(note.id);
        }
      };

      if (e.button === 1) {
        e.preventDefault();
        startPan();
        return;
      }

      if (board.tool === "sticky") {
        dropSticky();
        return;
      }

      if (board.tool === "rect") {
        const rect = createObject("rect", { x: world.x, y: world.y }, { w: MIN_SIZE, h: MIN_SIZE });
        board.setTool("select");
        if (!rect) return;
        board.select(rect.id);
        holdObject(rect.id);
        interaction.current = {
          type: "resize",
          pointerId: e.pointerId,
          id: rect.id,
          handle: "se",
          origin: { x: rect.x, y: rect.y, w: rect.w, h: rect.h },
          start: world,
          sx: e.clientX,
          sy: e.clientY,
          moved: false,
          drawn: true,
        };
        el.setPointerCapture(e.pointerId);
        setInteracting(true);
        return;
      }

      // Select tool: resize handle > object > empty canvas.
      const handleEl = target.closest("[data-handle]");
      if (handleEl && board.selectedId) {
        const o = board.objects[board.selectedId];
        if (o && online) {
          holdObject(o.id);
          interaction.current = {
            type: "resize",
            pointerId: e.pointerId,
            id: o.id,
            handle: handleEl.getAttribute("data-handle") as Handle,
            origin: { x: o.x, y: o.y, w: o.w, h: o.h },
            start: world,
            sx: e.clientX,
            sy: e.clientY,
            moved: false,
            drawn: false,
          };
          el.setPointerCapture(e.pointerId);
          setInteracting(true);
        }
        return;
      }

      const objEl = target.closest("[data-obj-id]");
      if (objEl) {
        const id = objEl.getAttribute("data-obj-id")!;
        const o = board.objects[id];
        if (!o) return;

        const now = performance.now();
        const last = lastObjectDown.current;
        if (last && last.id === id && now - last.t < DOUBLE_MS && o.kind === "sticky" && online) {
          lastObjectDown.current = null;
          board.select(id);
          board.setEditing(id);
          return;
        }
        lastObjectDown.current = { id, t: now };

        board.select(id);
        if (board.editingId !== id) board.setEditing(null);
        if (!online) return;

        bringToFront(id);
        holdObject(id);
        interaction.current = {
          type: "drag",
          pointerId: e.pointerId,
          id,
          dx: world.x - o.x,
          dy: world.y - o.y,
        };
        el.setPointerCapture(e.pointerId);
        setInteracting(true);
        return;
      }

      // Empty canvas: double-click drops a note, otherwise drag to pan.
      const now = performance.now();
      const prev = lastEmptyDown.current;
      if (prev && now - prev.t < DOUBLE_MS && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 8) {
        lastEmptyDown.current = null;
        dropSticky();
        return;
      }
      lastEmptyDown.current = { t: now, x: e.clientX, y: e.clientY };
      board.select(null);
      board.setEditing(null);
      startPan();
    },
    [containerRef, setInteracting, toWorld],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const world = toWorld(e.clientX, e.clientY);
      sendCursor(world.x, world.y);

      const it = interaction.current;
      if (!it || it.pointerId !== e.pointerId) return;
      const board = useBoardStore.getState();

      if (it.type === "pan") {
        board.setViewport({
          ...board.viewport,
          x: it.vx + (e.clientX - it.sx),
          y: it.vy + (e.clientY - it.sy),
        });
      } else if (it.type === "drag") {
        patchObject(it.id, { x: Math.round(world.x - it.dx), y: Math.round(world.y - it.dy) });
      } else {
        if (!it.moved && Math.hypot(e.clientX - it.sx, e.clientY - it.sy) > 3) it.moved = true;
        const dx = world.x - it.start.x;
        const dy = world.y - it.start.y;
        let { x, y, w, h } = it.origin;

        if (it.handle.includes("e")) w = it.origin.w + dx;
        if (it.handle.includes("w")) {
          w = it.origin.w - dx;
          x = it.origin.x + dx;
        }
        if (it.handle.includes("s")) h = it.origin.h + dy;
        if (it.handle.includes("n")) {
          h = it.origin.h - dy;
          y = it.origin.y + dy;
        }
        // Clamp size, then re-anchor the opposite edge so the shape doesn't slide.
        const cw = clamp(w, MIN_SIZE, MAX_SIZE);
        const ch = clamp(h, MIN_SIZE, MAX_SIZE);
        if (it.handle.includes("w")) x = it.origin.x + it.origin.w - cw;
        if (it.handle.includes("n")) y = it.origin.y + it.origin.h - ch;
        patchObject(it.id, {
          x: Math.round(x),
          y: Math.round(y),
          w: Math.round(cw),
          h: Math.round(ch),
        });
      }
    },
    [toWorld],
  );

  const endInteraction = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const it = interaction.current;
      const el = containerRef.current;
      if (!it || it.pointerId !== e.pointerId || !el) return;
      interaction.current = null;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      el.style.cursor = restingCursor();

      if (it.type === "pan") return;

      if (it.type === "resize" && it.drawn && !it.moved) {
        // A click with the rectangle tool drops a default-sized shape centred on the click.
        const size = DEFAULT_SIZE.rect;
        patchObject(it.id, {
          x: Math.round(it.origin.x - size.w / 2),
          y: Math.round(it.origin.y - size.h / 2),
          w: size.w,
          h: size.h,
        });
      }
      commitObject(it.id);
      releaseObject(it.id);
      setInteracting(false);
    },
    [containerRef, setInteracting],
  );

  // React attaches wheel listeners as passive, so preventDefault (needed to stop page
  // zoom/scroll) has to go through a native listener.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const board = useBoardStore.getState();
      const vp = board.viewport;
      if (e.ctrlKey || e.metaKey) {
        // Trackpad pinch arrives as ctrl+wheel with small deltas.
        const r = el.getBoundingClientRect();
        const delta = clamp(e.deltaY, -40, 40);
        board.setViewport(
          zoomAt(vp, vp.zoom * Math.exp(-delta * 0.01), { x: e.clientX - r.left, y: e.clientY - r.top }),
        );
      } else {
        board.setViewport({ ...vp, x: vp.x - e.deltaX, y: vp.y - e.deltaY });
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [containerRef]);

  return { onPointerDown, onPointerMove, onPointerUp: endInteraction, onPointerCancel: endInteraction };
}
