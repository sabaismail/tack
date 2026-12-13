"use client";

import { useBoardStore } from "../../lib/store/board-store";
import { useRoomStore } from "../../lib/store/room-store";
import { NoteIcon } from "../ui/icons";

export function EmptyState() {
  const empty = useBoardStore((s) => s.ids.length === 0);
  const online = useRoomStore((s) => s.status === "connected");
  const tool = useBoardStore((s) => s.tool);
  if (!empty || !online) return null;

  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center p-6 max-sm:pr-16">
      <div className="max-w-sm rounded-2xl border border-vellum-line bg-vellum p-6 text-center shadow-panel">
        <h2 className="text-xl font-semibold tracking-tight">This board is empty</h2>
        <p className="mt-2 text-ink-soft">
          Drop a sticky note to get started. Anyone with the room code sees it the moment you place it.
        </p>
        <button
          type="button"
          data-ui
          onClick={() => useBoardStore.getState().setTool("sticky")}
          className="pointer-events-auto mt-4 inline-flex items-center gap-2 rounded-lg bg-tack px-4 py-2 font-semibold text-ink hover:bg-tack-hover"
        >
          <NoteIcon width={18} height={18} />
          {tool === "sticky" ? "Click the board to place it" : "Add a sticky note"}
        </button>
        <p className="mt-3 text-sm text-ink-faint">Or double-click anywhere on the board.</p>
      </div>
    </div>
  );
}
