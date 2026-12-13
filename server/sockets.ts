import type { Server, Socket } from "socket.io";
import type { Peer } from "../src/types/board";
import type {
  ClientToServerEvents,
  JoinAck,
  RoomError,
  ServerToClientEvents,
} from "../src/types/events";
import { MAX_OBJECTS_PER_ROOM, MAX_PEERS_PER_ROOM, PEER_GRACE_MS } from "../src/lib/constants";
import {
  isRecord,
  isValidId,
  parseCursor,
  parseJoin,
  parseNewObject,
  parsePatch,
} from "../src/lib/validation";
import { TokenBucket } from "./rate-limit";
import type { RoomStore } from "./rooms";

export interface SocketData {
  ctx: { code: string; clientId: string } | null;
  ops: TokenBucket;
  cursor: TokenBucket;
  warnedAt: number;
}

export type IO = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
type TackSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

export function registerSocketHandlers(io: IO, store: RoomStore) {
  /** Remove a peer from its room. `immediate` skips the reconnect grace window. */
  function detach(socket: TackSocket, immediate: boolean) {
    const ctx = socket.data.ctx;
    if (!ctx) return;
    socket.data.ctx = null;
    socket.leave(ctx.code);

    const room = store.get(ctx.code);
    const entry = room?.peers.get(ctx.clientId);
    // A newer socket may already have taken over this identity (reconnect, duplicate tab).
    if (!room || !entry || entry.socketId !== socket.id) return;

    const finalize = () => {
      room.peers.delete(ctx.clientId);
      room.touch();
      io.to(ctx.code).emit("presence:leave", { id: ctx.clientId });
    };

    if (entry.leaveTimer) clearTimeout(entry.leaveTimer);
    if (immediate) {
      entry.leaveTimer = null;
      finalize();
    } else {
      entry.socketId = null;
      entry.leaveTimer = setTimeout(finalize, PEER_GRACE_MS);
    }
  }

  io.on("connection", (socket) => {
    socket.data = {
      ctx: null,
      ops: new TokenBucket(150, 300), // object ops per second, generous enough for 30 Hz drags
      cursor: new TokenBucket(40, 60),
      warnedAt: 0,
    };

    const fail = (error: RoomError) => socket.emit("room:error", error);

    const requireRoom = () => {
      const ctx = socket.data.ctx;
      if (!ctx) {
        fail({ code: "not_in_room", message: "Join a room first." });
        return null;
      }
      const room = store.get(ctx.code);
      if (!room) {
        fail({ code: "room_not_found", message: "This room no longer exists." });
        return null;
      }
      return { room, ctx };
    };

    const allowOp = () => {
      if (socket.data.ops.take()) return true;
      const now = Date.now();
      if (now - socket.data.warnedAt > 5000) {
        socket.data.warnedAt = now;
        fail({ code: "rate_limited", message: "Too many changes at once. Some were dropped." });
      }
      return false;
    };

    socket.on("room:join", (raw: unknown, ack: unknown) => {
      if (typeof ack !== "function") return;
      const reply = ack as (res: JoinAck) => void;
      const error = (code: RoomError["code"], message: string) =>
        reply({ ok: false, error: { code, message } });

      const join = parseJoin(raw);
      if (!join) return error("bad_payload", "Enter a valid room code and a display name.");

      const room = store.get(join.code);
      if (!room) return error("room_not_found", "No room with that code. It may have expired.");

      // Leaving a previous room on this socket first keeps ctx consistent.
      if (socket.data.ctx) detach(socket, true);

      const existing = room.peers.get(join.clientId);
      if (!existing && room.peers.size >= MAX_PEERS_PER_ROOM) {
        return error("room_full", `This room is full (${MAX_PEERS_PER_ROOM} people).`);
      }

      let peer: Peer;
      let announce = false;

      if (existing) {
        // Reconnect (or a duplicated tab with the same identity): keep colour, take over.
        if (existing.leaveTimer) clearTimeout(existing.leaveTimer);
        existing.leaveTimer = null;
        if (existing.socketId && existing.socketId !== socket.id) {
          const old = io.sockets.sockets.get(existing.socketId);
          if (old) {
            old.data.ctx = null;
            old.leave(room.code);
            old.emit("room:error", {
              code: "replaced",
              message: "This session was opened in another tab.",
            });
          }
        }
        announce = existing.peer.name !== join.name;
        existing.peer = { ...existing.peer, name: join.name };
        existing.socketId = socket.id;
        peer = existing.peer;
      } else {
        peer = { id: join.clientId, name: join.name, color: room.pickColor() };
        room.peers.set(peer.id, { peer, socketId: socket.id, leaveTimer: null });
        announce = true;
      }

      socket.data.ctx = { code: room.code, clientId: peer.id };
      socket.join(room.code);
      room.touch();
      if (announce) socket.to(room.code).emit("presence:join", peer);
      reply({ ok: true, snapshot: room.snapshot(peer) });
    });

    socket.on("room:leave", () => detach(socket, true));

    socket.on("object:create", (raw: unknown) => {
      const c = requireRoom();
      if (!c || !allowOp()) return;
      const input = parseNewObject(isRecord(raw) ? raw.object : null);
      if (!input) return fail({ code: "bad_payload", message: "That object was rejected." });

      const created = c.room.addObject(input, c.ctx.clientId);
      if (!created) {
        // Tell the sender to roll back its optimistic copy.
        socket.emit("object:delete", { id: input.id });
        return fail({
          code: "limit_reached",
          message: `This board is full (${MAX_OBJECTS_PER_ROOM} objects).`,
        });
      }
      c.room.touch();
      socket.to(c.ctx.code).emit("object:create", { object: created });
    });

    socket.on("object:update", (raw: unknown) => {
      const c = requireRoom();
      if (!c || !allowOp() || !isRecord(raw) || !isValidId(raw.id)) return;
      const patch = parsePatch(raw.patch);
      if (!patch) return;
      const result = c.room.patchObject(raw.id, patch);
      if (!result) return; // deleted concurrently: dropping the late update is correct
      c.room.touch();
      socket.to(c.ctx.code).emit("object:update", { id: raw.id, patch, rev: result.rev });
    });

    socket.on("object:delete", (raw: unknown) => {
      const c = requireRoom();
      if (!c || !allowOp() || !isRecord(raw) || !isValidId(raw.id)) return;
      if (!c.room.removeObject(raw.id)) return;
      c.room.touch();
      socket.to(c.ctx.code).emit("object:delete", { id: raw.id });
    });

    socket.on("cursor:move", (raw: unknown) => {
      const ctx = socket.data.ctx;
      if (!ctx || !socket.data.cursor.take()) return;
      const pos = parseCursor(raw);
      if (!pos) return;
      // volatile: if a client is mid-reconnect or backed up, stale cursors are just dropped.
      socket.to(ctx.code).volatile.emit("cursor:move", { id: ctx.clientId, ...pos });
    });

    socket.on("disconnect", () => detach(socket, false));
  });
}
