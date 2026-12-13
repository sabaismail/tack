"use client";

import { useBoardStore } from "../../lib/store/board-store";

const HANDLES = [
  { id: "nw", cursor: "nwse-resize", fx: 0, fy: 0 },
  { id: "ne", cursor: "nesw-resize", fx: 1, fy: 0 },
  { id: "sw", cursor: "nesw-resize", fx: 0, fy: 1 },
  { id: "se", cursor: "nwse-resize", fx: 1, fy: 1 },
] as const;

/** Outline and resize handles for the selected object, drawn in world space, sized in screen px. */
export function SelectionLayer() {
  const id = useBoardStore((s) => s.selectedId);
  return id ? <SelectionBox id={id} /> : null;
}

function SelectionBox({ id }: { id: string }) {
  const x = useBoardStore((s) => s.objects[id]?.x);
  const y = useBoardStore((s) => s.objects[id]?.y);
  const w = useBoardStore((s) => s.objects[id]?.w);
  const h = useBoardStore((s) => s.objects[id]?.h);
  const zoom = useBoardStore((s) => s.viewport.zoom);
  if (x === undefined || y === undefined || w === undefined || h === undefined) return null;

  const pad = 5 / zoom;
  const visible = 9 / zoom;
  const hit = 24 / zoom;

  return (
    <g>
      <rect
        x={x - pad}
        y={y - pad}
        width={w + pad * 2}
        height={h + pad * 2}
        rx={4 / zoom}
        fill="none"
        stroke="#F2B01E"
        strokeWidth={2 / zoom}
        strokeDasharray={`${6 / zoom} ${4 / zoom}`}
        pointerEvents="none"
      />
      {HANDLES.map((hd) => {
        const cx = x - pad + hd.fx * (w + pad * 2);
        const cy = y - pad + hd.fy * (h + pad * 2);
        return (
          <g key={hd.id} data-handle={hd.id} style={{ cursor: hd.cursor }}>
            <rect x={cx - hit / 2} y={cy - hit / 2} width={hit} height={hit} fill="transparent" />
            <rect
              x={cx - visible / 2}
              y={cy - visible / 2}
              width={visible}
              height={visible}
              rx={2 / zoom}
              fill="#F4F6F4"
              stroke="#14201B"
              strokeWidth={1.5 / zoom}
            />
          </g>
        );
      })}
    </g>
  );
}
