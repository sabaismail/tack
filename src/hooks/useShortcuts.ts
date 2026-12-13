"use client";

import { useEffect } from "react";
import { duplicateObject, removeSelected } from "../lib/actions";
import { getCanvasSize } from "../lib/canvas-size";
import { zoomAt } from "../lib/geometry";
import { useBoardStore } from "../lib/store/board-store";

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

/** V select, N sticky, R rectangle, Delete/Backspace remove, Esc cancel, +/-/0 zoom, Ctrl/Cmd+D duplicate. */
export function useShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const board = useBoardStore.getState();

      if (e.key === "Escape") {
        if (board.editingId) (document.activeElement as HTMLElement | null)?.blur();
        board.setEditing(null);
        board.select(null);
        board.setTool("select");
        return;
      }
      if (isTyping(e.target)) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        if (board.selectedId) duplicateObject(board.selectedId);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key) {
        case "v":
        case "V":
          board.setTool("select");
          break;
        case "n":
        case "N":
          board.setTool("sticky");
          break;
        case "r":
        case "R":
          board.setTool("rect");
          break;
        case "Delete":
        case "Backspace":
          if (board.selectedId) {
            e.preventDefault();
            removeSelected();
          }
          break;
        case "+":
        case "=":
        case "-":
        case "_": {
          const { w, h } = getCanvasSize();
          const factor = e.key === "-" || e.key === "_" ? 1 / 1.2 : 1.2;
          board.setViewport(zoomAt(board.viewport, board.viewport.zoom * factor, { x: w / 2, y: h / 2 }));
          break;
        }
        case "0": {
          const { w, h } = getCanvasSize();
          board.setViewport(zoomAt(board.viewport, 1, { x: w / 2, y: h / 2 }));
          break;
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
