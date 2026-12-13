"use client";

import { useEffect, useRef } from "react";
import { useCanvasInteractions } from "../../hooks/useCanvasInteractions";
import { setCanvasSize } from "../../lib/canvas-size";
import { fitToObjects } from "../../lib/geometry";
import { useBoardStore } from "../../lib/store/board-store";
import { useRoomStore } from "../../lib/store/room-store";
import { ObjectLayer } from "./BoardObjectView";
import { CursorLayer } from "./CursorLayer";
import { EmptyState } from "./EmptyState";
import { SelectionBar } from "./SelectionBar";
import { SelectionLayer } from "./SelectionLayer";
import { GridBackground, SvgWorld } from "./WorldLayers";

export function Canvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const handlers = useCanvasInteractions(containerRef);
  const tool = useBoardStore((s) => s.tool);
  const synced = useRoomStore((s) => s.hasSynced);

  // Track size for zoom-to-centre and the initial fit.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setCanvasSize(el.clientWidth, el.clientHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Frame the existing board once, on first join. Reconnects don't move your view.
  useEffect(() => {
    const el = containerRef.current;
    if (!synced || !el) return;
    const board = useBoardStore.getState();
    board.setViewport(
      fitToObjects(Object.values(board.objects), { w: el.clientWidth, h: el.clientHeight }),
    );
  }, [synced]);

  return (
    <div
      ref={containerRef}
      data-interacting="false"
      className="absolute inset-0 touch-none select-none overflow-hidden"
      style={{ cursor: tool === "select" ? "default" : "crosshair" }}
      {...handlers}
    >
      <GridBackground />
      <svg className="absolute inset-0 h-full w-full" role="application" aria-label="Whiteboard">
        <SvgWorld>
          <ObjectLayer />
          <SelectionLayer />
        </SvgWorld>
      </svg>
      <CursorLayer />
      <SelectionBar />
      <EmptyState />
    </div>
  );
}
