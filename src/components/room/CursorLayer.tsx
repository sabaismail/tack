"use client";

import { useShallow } from "zustand/react/shallow";
import { useBoardStore } from "../../lib/store/board-store";
import { useCursorStore } from "../../lib/store/cursor-store";
import { useRoomStore } from "../../lib/store/room-store";
import { HtmlWorld } from "./WorldLayers";

/**
 * Remote cursors are positioned in world coordinates inside the same pan/zoom transform
 * as the board, so panning needs no per-cursor work. Each cursor subscribes to its own
 * position only, so cursor traffic never touches the board components.
 */
export function CursorLayer() {
  const selfId = useRoomStore((s) => s.you?.id);
  const ids = useRoomStore(useShallow((s) => Object.keys(s.peers)));
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <HtmlWorld>
        {ids
          .filter((id) => id !== selfId)
          .map((id) => (
            <RemoteCursor key={id} id={id} />
          ))}
      </HtmlWorld>
    </div>
  );
}

function RemoteCursor({ id }: { id: string }) {
  const peer = useRoomStore((s) => s.peers[id]);
  const pos = useCursorStore((s) => s.positions[id]);
  const zoom = useBoardStore((s) => s.viewport.zoom);
  if (!peer || !pos) return null;

  return (
    <div
      className="absolute left-0 top-0 will-change-transform"
      style={{
        transform: `translate(${pos.x}px, ${pos.y}px) scale(${1 / zoom})`,
        transformOrigin: "0 0",
        transition: "transform 90ms linear",
      }}
    >
      <svg width="18" height="22" viewBox="0 0 18 22" className="drop-shadow">
        <path
          d="M1.5 1.5 1.5 17.2 5.6 13.4 8.4 20 11.2 18.8 8.5 12.4 14.2 12.4Z"
          fill={peer.color}
          stroke="#14201B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="absolute left-4 top-4 max-w-[160px] truncate whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-semibold text-ink shadow"
        style={{ backgroundColor: peer.color }}
      >
        {peer.name}
      </span>
    </div>
  );
}
