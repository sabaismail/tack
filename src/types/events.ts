import type { BoardObject, NewObject, ObjectPatch, Peer, RoomSnapshot } from "./board";

export type RoomErrorCode =
  | "invalid_code"
  | "invalid_name"
  | "room_not_found"
  | "room_full"
  | "rate_limited"
  | "limit_reached"
  | "not_in_room"
  | "bad_payload"
  | "replaced";

export interface RoomError {
  code: RoomErrorCode;
  message: string;
}

export interface JoinPayload {
  code: string;
  name: string;
  /** Stable per-tab id so a reconnect keeps the same identity and colour. */
  clientId: string;
}

export type JoinAck = { ok: true; snapshot: RoomSnapshot } | { ok: false; error: RoomError };

export interface ClientToServerEvents {
  "room:join": (payload: JoinPayload, ack: (res: JoinAck) => void) => void;
  "room:leave": () => void;
  "object:create": (p: { object: NewObject }) => void;
  "object:update": (p: { id: string; patch: ObjectPatch }) => void;
  "object:delete": (p: { id: string }) => void;
  "cursor:move": (p: { x: number; y: number }) => void;
}

export interface ServerToClientEvents {
  "presence:join": (peer: Peer) => void;
  "presence:leave": (p: { id: string }) => void;
  "object:create": (p: { object: BoardObject }) => void;
  "object:update": (p: { id: string; patch: ObjectPatch; rev: number }) => void;
  "object:delete": (p: { id: string }) => void;
  "cursor:move": (p: { id: string; x: number; y: number }) => void;
  "room:error": (e: RoomError) => void;
}
