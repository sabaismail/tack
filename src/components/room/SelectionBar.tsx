"use client";

import { commitObject, duplicateObject, patchObject, removeObject } from "../../lib/actions";
import { RECT_COLORS, STICKY_COLORS } from "../../lib/constants";
import { useBoardStore } from "../../lib/store/board-store";
import { useRoomStore } from "../../lib/store/room-store";
import { DuplicateIcon, TrashIcon } from "../ui/icons";

/** Floating colour / duplicate / delete bar that follows the selected object. */
export function SelectionBar() {
  const id = useBoardStore((s) => s.selectedId);
  return id ? <Bar id={id} /> : null;
}

function Bar({ id }: { id: string }) {
  const o = useBoardStore((s) => s.objects[id]);
  const vp = useBoardStore((s) => s.viewport);
  const online = useRoomStore((s) => s.status === "connected");
  if (!o) return null;

  const centerX = (o.x + o.w / 2) * vp.zoom + vp.x;
  const top = o.y * vp.zoom + vp.y;
  const bottom = (o.y + o.h) * vp.zoom + vp.y;
  const above = top > 84;
  const palette = o.kind === "sticky" ? STICKY_COLORS : RECT_COLORS;

  return (
    <div
      data-ui
      role="toolbar"
      aria-label="Selected object"
      className="absolute z-10 flex items-center gap-1 rounded-xl border border-vellum-line bg-vellum p-1.5 shadow-panel"
      style={{
        left: centerX,
        top: above ? top - 16 : bottom + 16,
        transform: `translate(-50%, ${above ? "-100%" : "0"})`,
      }}
    >
      {palette.map((c) => (
        <button
          key={c}
          type="button"
          disabled={!online}
          aria-label={`Colour ${c}`}
          aria-pressed={o.color.toLowerCase() === c.toLowerCase()}
          onClick={() => {
            patchObject(id, { color: c });
            commitObject(id);
          }}
          className="h-6 w-6 rounded-full border border-ink/30 transition-transform hover:scale-110 disabled:opacity-40 aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-vellum"
          style={{ backgroundColor: c }}
        />
      ))}
      <span className="mx-1 h-5 w-px bg-vellum-line" />
      <button
        type="button"
        disabled={!online}
        aria-label="Duplicate (Ctrl+D)"
        title="Duplicate (Ctrl+D)"
        onClick={() => duplicateObject(id)}
        className="grid h-7 w-7 place-items-center rounded-md text-ink-soft hover:bg-vellum-2 hover:text-ink disabled:opacity-40"
      >
        <DuplicateIcon width={17} height={17} />
      </button>
      <button
        type="button"
        disabled={!online}
        aria-label="Delete (Del)"
        title="Delete (Del)"
        onClick={() => removeObject(id)}
        className="grid h-7 w-7 place-items-center rounded-md text-ink-soft hover:bg-signal/10 hover:text-signal disabled:opacity-40"
      >
        <TrashIcon width={17} height={17} />
      </button>
    </div>
  );
}
