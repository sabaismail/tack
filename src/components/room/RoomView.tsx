"use client";

import { useShortcuts } from "../../hooks/useShortcuts";
import { useRoomSession } from "../../hooks/useRoomSession";
import { useRoomStore } from "../../lib/store/room-store";
import { startSession } from "../../lib/socket/session";
import { Canvas } from "./Canvas";
import { ReconnectBanner } from "./ReconnectBanner";
import { RoomHeader } from "./RoomHeader";
import { ConnectingOverlay, RoomErrorScreen } from "./RoomStatusScreens";
import { Toolbar } from "./Toolbar";
import { ZoomControls } from "./ZoomControls";

const TITLES: Record<string, string> = {
  room_not_found: "We couldn't open this room",
  room_full: "This room is full",
  replaced: "Opened in another tab",
  bad_payload: "That room link isn't valid",
};

export function RoomView({ code, name }: { code: string; name: string }) {
  useRoomSession(code, name);
  useShortcuts();

  const status = useRoomStore((s) => s.status);
  const error = useRoomStore((s) => s.error);

  if (status === "failed" && error) {
    return (
      <RoomErrorScreen
        title={TITLES[error.code] ?? "Couldn't join the room"}
        message={error.message}
        onRetry={error.code === "replaced" ? () => startSession(code, name) : undefined}
      />
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-mat">
      <RoomHeader code={code} />
      <main className="relative min-h-0 flex-1">
        <Canvas />
        <Toolbar />
        <ZoomControls />
        <ReconnectBanner />
        {status === "connecting" && <ConnectingOverlay code={code} />}
      </main>
    </div>
  );
}
