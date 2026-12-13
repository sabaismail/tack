"use client";

import { useShallow } from "zustand/react/shallow";
import { useRoomStore } from "../../lib/store/room-store";

const MAX_AVATARS = 5;

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "?";
  const second = parts.length > 1 ? parts[parts.length - 1]![0] : "";
  return (first + second).toUpperCase();
}

export function PresenceStack() {
  const selfId = useRoomStore((s) => s.you?.id);
  const peers = useRoomStore(useShallow((s) => Object.values(s.peers)));
  const sorted = [...peers].sort((a, b) => (a.id === selfId ? -1 : b.id === selfId ? 1 : 0));
  const shown = sorted.slice(0, MAX_AVATARS);
  const extra = sorted.length - shown.length;

  return (
    <div
      className="flex items-center gap-2"
      role="group"
      aria-label={`${sorted.length} ${sorted.length === 1 ? "person" : "people"} online`}
    >
      <div className="flex -space-x-2">
        {shown.map((p) => (
          <span
            key={p.id}
            title={p.id === selfId ? `${p.name} (you)` : p.name}
            className="grid h-8 w-8 animate-pop place-items-center rounded-full text-xs font-bold text-ink ring-2 ring-vellum"
            style={{ backgroundColor: p.color }}
          >
            {initials(p.name)}
          </span>
        ))}
        {extra > 0 && (
          <span
            title={sorted
              .slice(MAX_AVATARS)
              .map((p) => p.name)
              .join(", ")}
            className="grid h-8 w-8 place-items-center rounded-full bg-ink text-xs font-bold text-vellum ring-2 ring-vellum"
          >
            +{extra}
          </span>
        )}
      </div>
      <span className="hidden text-sm text-ink-soft md:inline">{sorted.length} online</span>
    </div>
  );
}
