import type { JoinAck, RoomError } from "../../types/events";
import { getClientId } from "../identity";
import { useBoardStore } from "../store/board-store";
import { useCursorStore } from "../store/cursor-store";
import { useRoomStore } from "../store/room-store";
import { toast } from "../store/toast-store";
import { getSocket, type TackSocket } from "./client";

/**
 * Owns the socket lifecycle and funnels inbound events into the stores. This is the only
 * module that writes remote data into client state.
 */

interface Credentials {
  code: string;
  name: string;
}

let creds: Credentials | null = null;
let bound = false;
let connectErrors = 0;

const MAX_INITIAL_CONNECT_ERRORS = 5;
const JOIN_TIMEOUT_MS = 8000;

function fail(error: RoomError) {
  useRoomStore.getState().fail(error);
  creds = null;
  getSocket().disconnect();
}

function join() {
  if (!creds) return;
  const { code, name } = creds;
  const socket = getSocket();

  socket
    .timeout(JOIN_TIMEOUT_MS)
    .emit("room:join", { code, name, clientId: getClientId() }, (err: Error | null, res?: JoinAck) => {
      if (!creds || creds.code !== code) return; // session changed while we waited
      if (err || !res) {
        // The server didn't answer. Cycle the connection rather than hang on a dead socket.
        socket.disconnect().connect();
        return;
      }
      if (!res.ok) return fail(res.error);

      const room = useRoomStore.getState();
      const isResync = room.hasSynced;
      // Snapshot is authoritative: it replaces local state wholesale, which is what
      // heals any divergence from the time we were offline.
      useBoardStore.getState().setSnapshot(res.snapshot.objects);
      room.applySnapshot(res.snapshot.you, res.snapshot.peers);
      useCursorStore.getState().clear();
      connectErrors = 0;
      if (isResync) toast.success("Back online. Board resynced.");
    });
}

function bind(socket: TackSocket) {
  if (bound) return;
  bound = true;

  socket.on("connect", join);

  socket.on("disconnect", (reason) => {
    if (!creds || reason === "io client disconnect") return;
    useRoomStore.getState().setStatus("reconnecting");
    useCursorStore.getState().clear();
    // Server-initiated disconnects don't auto-reconnect.
    if (reason === "io server disconnect") setTimeout(() => creds && socket.connect(), 500);
  });

  socket.on("connect_error", () => {
    if (!creds) return;
    const room = useRoomStore.getState();
    if (room.hasSynced) {
      room.setStatus("reconnecting");
      return;
    }
    connectErrors += 1;
    if (connectErrors >= MAX_INITIAL_CONNECT_ERRORS) {
      fail({ code: "room_not_found", message: "Can't reach the server. Check your connection and try again." });
    }
  });

  socket.on("presence:join", (peer) => {
    const room = useRoomStore.getState();
    const known = Boolean(room.peers[peer.id]);
    room.upsertPeer(peer);
    if (!known && peer.id !== room.you?.id) toast.info(`${peer.name} joined`);
  });

  socket.on("presence:leave", ({ id }) => {
    const room = useRoomStore.getState();
    const peer = room.peers[id];
    room.removePeer(id);
    useCursorStore.getState().remove(id);
    if (peer && id !== room.you?.id) toast.info(`${peer.name} left`);
  });

  socket.on("object:create", ({ object }) => useBoardStore.getState().addLocal(object));
  socket.on("object:update", ({ id, patch }) =>
    useBoardStore.getState().patchLocal(id, patch, { remote: true }),
  );
  socket.on("object:delete", ({ id }) => useBoardStore.getState().removeLocal(id));
  socket.on("cursor:move", ({ id, x, y }) => useCursorStore.getState().set(id, x, y));

  socket.on("room:error", (error) => {
    if (error.code === "replaced" || error.code === "room_not_found") return fail(error);
    toast.error(error.message);
  });
}

export function startSession(code: string, name: string) {
  const socket = getSocket();
  creds = { code, name };
  connectErrors = 0;
  useRoomStore.getState().beginJoin(code);
  bind(socket);
  if (socket.connected) join();
  else socket.connect();
}

export function stopSession() {
  const socket = getSocket();
  if (socket.connected) socket.emit("room:leave");
  creds = null;
  socket.disconnect();
  useBoardStore.getState().reset();
  useCursorStore.getState().clear();
  useRoomStore.getState().reset();
}
