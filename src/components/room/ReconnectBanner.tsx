"use client";

import { useRoomStore } from "../../lib/store/room-store";
import { Spinner } from "../ui/icons";

export function ReconnectBanner() {
  const status = useRoomStore((s) => s.status);
  if (status !== "reconnecting") return null;

  return (
    <div
      role="status"
      className="absolute inset-x-0 top-0 z-20 flex animate-slide-down items-center justify-center gap-3 bg-tack px-4 py-2 text-sm font-semibold text-ink shadow-panel"
    >
      <Spinner />
      <span>
        Connection lost. Reconnecting… <span className="font-normal">Editing is paused until you&apos;re back.</span>
      </span>
    </div>
  );
}
