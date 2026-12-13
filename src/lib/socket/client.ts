import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "../../types/events";

export type TackSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: TackSocket | null = null;

/**
 * Lazily created singleton. `autoConnect: false` so the session layer decides when to
 * connect. Same-origin by default; set NEXT_PUBLIC_SOCKET_URL to point elsewhere.
 */
export function getSocket(): TackSocket {
  if (!socket) {
    const opts = {
      autoConnect: false,
      reconnection: true,
      reconnectionDelay: 500,
      reconnectionDelayMax: 4000,
    };
    const url = process.env.NEXT_PUBLIC_SOCKET_URL;
    socket = url ? io(url, opts) : io(opts);
  }
  return socket;
}
