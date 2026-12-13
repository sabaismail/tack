"use client";

import type { ComponentType, SVGProps } from "react";
import { removeSelected } from "../../lib/actions";
import { useBoardStore } from "../../lib/store/board-store";
import { useRoomStore } from "../../lib/store/room-store";
import type { Tool } from "../../types/board";
import { NoteIcon, RectIcon, SelectIcon, TrashIcon } from "../ui/icons";

const TOOLS: { id: Tool; label: string; key: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { id: "select", label: "Select", key: "V", Icon: SelectIcon },
  { id: "sticky", label: "Sticky note", key: "N", Icon: NoteIcon },
  { id: "rect", label: "Rectangle", key: "R", Icon: RectIcon },
];

function Tip({ label, shortcut }: { label: string; shortcut: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-30 ml-3 hidden -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs text-vellum opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:flex max-sm:bottom-full max-sm:left-1/2 max-sm:top-auto max-sm:ml-0 max-sm:mb-3 max-sm:-translate-x-1/2 max-sm:translate-y-0"
    >
      {label}
      <kbd className="rounded bg-vellum/15 px-1 font-sans text-[11px]">{shortcut}</kbd>
    </span>
  );
}

export function Toolbar() {
  const tool = useBoardStore((s) => s.tool);
  const hasSelection = useBoardStore((s) => s.selectedId !== null);
  const online = useRoomStore((s) => s.status === "connected");

  const btn =
    "group relative grid h-10 w-10 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-vellum-2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <div
      role="toolbar"
      aria-label="Tools"
      aria-orientation="vertical"
      data-ui
      className="absolute left-3 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1 rounded-2xl border border-vellum-line bg-vellum p-1.5 shadow-panel max-sm:bottom-4 max-sm:left-1/2 max-sm:top-auto max-sm:-translate-x-1/2 max-sm:translate-y-0 max-sm:flex-row"
    >
      {TOOLS.map(({ id, label, key, Icon }) => {
        const active = tool === id;
        return (
          <button
            key={id}
            type="button"
            aria-label={`${label} (${key})`}
            aria-pressed={active}
            disabled={id !== "select" && !online}
            onClick={() => useBoardStore.getState().setTool(id)}
            className={`${btn} ${active ? "!bg-tack !text-ink" : ""}`}
          >
            <Icon />
            <Tip label={label} shortcut={key} />
          </button>
        );
      })}
      <span className="mx-1 h-px bg-vellum-line max-sm:mx-0 max-sm:my-1 max-sm:h-auto max-sm:w-px" />
      <button
        type="button"
        aria-label="Delete selected (Del)"
        disabled={!hasSelection || !online}
        onClick={removeSelected}
        className={`${btn} hover:!bg-signal/10 hover:!text-signal`}
      >
        <TrashIcon />
        <Tip label="Delete" shortcut="Del" />
      </button>
    </div>
  );
}
