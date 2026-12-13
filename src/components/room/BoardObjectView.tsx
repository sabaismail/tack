"use client";

import { memo, useEffect, useRef } from "react";
import { commitObject, patchObject } from "../../lib/actions";
import { TEXT_MAX_LENGTH } from "../../lib/constants";
import { useBoardStore } from "../../lib/store/board-store";

// Each object subscribes only to its own record, so a drag re-renders one component.

const SHADOW = "rgba(10,25,18,.28)";
const NOTE_HEADER = 26;

function NoteEditor({ id, text }: { id: string; text: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Deferred so the pointerdown that created/selected the note can't steal focus back.
    const t = setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }, 30);
    return () => clearTimeout(t);
  }, []);

  return (
    <textarea
      ref={ref}
      value={text}
      maxLength={TEXT_MAX_LENGTH}
      placeholder="Type something"
      spellCheck={false}
      aria-label="Sticky note text"
      onChange={(e) => patchObject(id, { text: e.target.value })}
      onBlur={() => {
        commitObject(id);
        const board = useBoardStore.getState();
        if (board.editingId === id) board.setEditing(null);
      }}
      className="note-text h-full w-full resize-none bg-transparent p-0 outline-none placeholder:text-ink/40"
    />
  );
}

const StickyView = memo(function StickyView({ id }: { id: string }) {
  const o = useBoardStore((s) => s.objects[id]);
  const editing = useBoardStore((s) => s.editingId === id);
  if (!o) return null;

  return (
    <g
      data-obj-id={id}
      className="board-object"
      style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
    >
      <rect x={0} y={5} width={o.w} height={o.h} rx={3} fill={SHADOW} />
      <rect width={o.w} height={o.h} rx={3} fill={o.color} />
      <circle cx={o.w / 2} cy={13} r={5.5} fill="#14201B" opacity={0.88} />
      <circle cx={o.w / 2 - 1.6} cy={11.4} r={1.6} fill="#fff" opacity={0.7} />
      <foreignObject x={0} y={NOTE_HEADER} width={o.w} height={Math.max(o.h - NOTE_HEADER, 1)}>
        <div className="note-text h-full w-full overflow-hidden px-4 pb-3 pt-1">
          {editing ? <NoteEditor id={id} text={o.text} /> : o.text}
        </div>
      </foreignObject>
    </g>
  );
});

const RectView = memo(function RectView({ id }: { id: string }) {
  const o = useBoardStore((s) => s.objects[id]);
  if (!o) return null;

  return (
    <g
      data-obj-id={id}
      className="board-object"
      style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
    >
      <rect x={0} y={4} width={o.w} height={o.h} rx={6} fill={SHADOW} />
      <rect width={o.w} height={o.h} rx={6} fill={o.color} stroke="#14201B" strokeWidth={2} />
    </g>
  );
});

export const BoardObjectView = memo(function BoardObjectView({ id }: { id: string }) {
  const kind = useBoardStore((s) => s.objects[id]?.kind);
  if (!kind) return null;
  return kind === "sticky" ? <StickyView id={id} /> : <RectView id={id} />;
});

/** Renders every object in paint order. Re-renders only when objects are added, removed or re-stacked. */
export function ObjectLayer() {
  const ids = useBoardStore((s) => s.ids);
  return (
    <>
      {ids.map((id) => (
        <BoardObjectView key={id} id={id} />
      ))}
    </>
  );
}
