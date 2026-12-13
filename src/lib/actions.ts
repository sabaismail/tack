import type { BoardObject, NewObject, ObjectKind, ObjectPatch } from "../types/board";
import {
  CURSOR_EMIT_INTERVAL_MS,
  DEFAULT_COLOR,
  DEFAULT_SIZE,
  PATCH_EMIT_INTERVAL_MS,
} from "./constants";
import { randomId } from "./ids";
import { emitCreate, emitCursor, emitDelete, emitUpdate } from "./socket/emitters";
import { releaseObject, useBoardStore } from "./store/board-store";
import { useRoomStore } from "./store/room-store";
import { createPatchBatcher, throttle } from "./throttle";

/**
 * Everything the UI does to the board goes through here: apply optimistically to the
 * local store first (so dragging never waits on the network), then emit the operation.
 */

const batcher = createPatchBatcher(emitUpdate, PATCH_EMIT_INTERVAL_MS);

const isOnline = () => useRoomStore.getState().status === "connected";

export function createObject(
  kind: ObjectKind,
  at: { x: number; y: number },
  size: { w: number; h: number } = DEFAULT_SIZE[kind],
  overrides: Partial<Pick<NewObject, "text" | "color">> = {},
): BoardObject | null {
  const you = useRoomStore.getState().you;
  if (!isOnline() || !you) return null;

  const board = useBoardStore.getState();
  const input: NewObject = {
    id: randomId(),
    kind,
    x: at.x,
    y: at.y,
    w: size.w,
    h: size.h,
    text: overrides.text ?? "",
    color: overrides.color ?? DEFAULT_COLOR[kind],
    z: board.maxZ() + 1,
  };
  const object: BoardObject = { ...input, rev: 0, by: you.id };
  board.addLocal(object);
  emitCreate(input);
  return object;
}

/** Local apply + queued emit. Safe to call on every pointermove or keystroke. */
export function patchObject(id: string, patch: ObjectPatch) {
  if (!isOnline()) return;
  useBoardStore.getState().patchLocal(id, patch);
  batcher.push(id, patch);
}

/** Send any queued patch for this object now (call on pointerup / blur). */
export function commitObject(id: string) {
  batcher.flush(id);
}

export function removeObject(id: string) {
  if (!isOnline()) return;
  batcher.drop(id);
  releaseObject(id);
  useBoardStore.getState().removeLocal(id);
  emitDelete(id);
}

export function removeSelected() {
  const { selectedId } = useBoardStore.getState();
  if (selectedId) removeObject(selectedId);
}

export function bringToFront(id: string) {
  const board = useBoardStore.getState();
  const object = board.objects[id];
  if (!object || object.z === board.maxZ()) return;
  patchObject(id, { z: board.maxZ() + 1 });
  commitObject(id);
}

export function duplicateObject(id: string) {
  const board = useBoardStore.getState();
  const src = board.objects[id];
  if (!src) return;
  const copy = createObject(src.kind, { x: src.x + 24, y: src.y + 24 }, { w: src.w, h: src.h }, {
    text: src.text,
    color: src.color,
  });
  if (copy) board.select(copy.id);
}

export function clearPending() {
  batcher.clear();
}

/** Cursor positions are lossy by design: throttled, volatile, never queued. */
export const sendCursor = throttle((x: number, y: number) => emitCursor(x, y), CURSOR_EMIT_INTERVAL_MS);
