"use client";

import { getCanvasSize } from "../../lib/canvas-size";
import { fitToObjects, zoomAt } from "../../lib/geometry";
import { useBoardStore } from "../../lib/store/board-store";
import { FitIcon, MinusIcon, PlusIcon } from "../ui/icons";

export function ZoomControls() {
  const zoom = useBoardStore((s) => s.viewport.zoom);

  const zoomBy = (factor: number) => {
    const board = useBoardStore.getState();
    const { w, h } = getCanvasSize();
    board.setViewport(zoomAt(board.viewport, board.viewport.zoom * factor, { x: w / 2, y: h / 2 }));
  };
  const reset = () => {
    const board = useBoardStore.getState();
    const { w, h } = getCanvasSize();
    board.setViewport(zoomAt(board.viewport, 1, { x: w / 2, y: h / 2 }));
  };
  const fit = () => {
    const board = useBoardStore.getState();
    board.setViewport(fitToObjects(Object.values(board.objects), getCanvasSize()));
  };

  const btn =
    "grid h-9 w-9 place-items-center rounded-lg text-ink-soft hover:bg-vellum-2 hover:text-ink";

  return (
    <div className="absolute bottom-4 right-3 z-10 flex flex-col items-end gap-2 max-sm:bottom-20">
      <p className="hidden text-xs text-vellum/75 md:block">Scroll to pan. Ctrl + scroll to zoom.</p>
      <div
        data-ui
        role="group"
        aria-label="Zoom"
        className="flex items-center rounded-xl border border-vellum-line bg-vellum p-1 shadow-panel max-sm:flex-col"
      >
        <button type="button" aria-label="Zoom out (-)" onClick={() => zoomBy(1 / 1.2)} className={btn}>
          <MinusIcon width={18} height={18} />
        </button>
        <button
          type="button"
          aria-label="Reset zoom to 100% (0)"
          onClick={reset}
          className="h-9 min-w-[3.25rem] rounded-lg px-1 text-sm font-semibold tabular-nums text-ink hover:bg-vellum-2"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" aria-label="Zoom in (+)" onClick={() => zoomBy(1.2)} className={btn}>
          <PlusIcon width={18} height={18} />
        </button>
        <span className="mx-1 h-5 w-px bg-vellum-line max-sm:mx-0 max-sm:my-1 max-sm:h-px max-sm:w-5" />
        <button type="button" aria-label="Fit board to screen" title="Fit board to screen" onClick={fit} className={btn}>
          <FitIcon width={18} height={18} />
        </button>
      </div>
    </div>
  );
}
