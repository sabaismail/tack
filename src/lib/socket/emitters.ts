import type { NewObject, ObjectPatch } from "../../types/board";
import { getSocket } from "./client";

// Outbound events. Every emitter is a no-op while disconnected: editing is paused during
// an outage (the UI says so) and the next snapshot is the source of truth.

const live = () => {
  const s = getSocket();
  return s.connected ? s : null;
};

export const emitCreate = (object: NewObject) => live()?.emit("object:create", { object });
export const emitUpdate = (id: string, patch: ObjectPatch) => live()?.emit("object:update", { id, patch });
export const emitDelete = (id: string) => live()?.emit("object:delete", { id });
export const emitCursor = (x: number, y: number) => live()?.volatile.emit("cursor:move", { x, y });
