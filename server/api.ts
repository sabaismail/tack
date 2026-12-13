import type { IncomingMessage, ServerResponse } from "node:http";
import { normalizeCode, isValidCode } from "../src/lib/validation";
import { TokenBucket } from "./rate-limit";
import type { RoomStore } from "./rooms";

// The REST endpoints live on the custom server (not in Next route handlers) so they
// share the same in-memory RoomStore as the sockets. Route handlers run in Next's own
// module graph and would see a different copy of the store.

const createBuckets = new Map<string, TokenBucket>();

function clientIp(req: IncomingMessage): string {
  const fwd = req.headers["x-forwarded-for"];
  const first = typeof fwd === "string" ? fwd.split(",")[0]?.trim() : undefined;
  return first || req.socket.remoteAddress || "unknown";
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(body));
}

/** Returns true when the request was handled here; false means "hand it to Next". */
export function handleApi(req: IncomingMessage, res: ServerResponse, store: RoomStore): boolean {
  const { pathname } = new URL(req.url ?? "/", "http://localhost");

  if (pathname === "/healthz") {
    send(res, 200, { ok: true, rooms: store.size });
    return true;
  }

  if (pathname === "/api/rooms") {
    if (req.method !== "POST") {
      send(res, 405, { error: "Method not allowed" });
      return true;
    }
    const ip = clientIp(req);
    if (createBuckets.size > 10_000) createBuckets.clear();
    let bucket = createBuckets.get(ip);
    if (!bucket) {
      bucket = new TokenBucket(10 / 60, 10); // ~10 rooms per minute per IP
      createBuckets.set(ip, bucket);
    }
    if (!bucket.take()) {
      send(res, 429, { error: "Too many rooms created. Try again in a minute." });
      return true;
    }
    const room = store.create();
    if (!room) {
      send(res, 503, { error: "The server is at capacity. Try again shortly." });
      return true;
    }
    send(res, 201, { code: room.code });
    return true;
  }

  const match = /^\/api\/rooms\/([^/]+)$/.exec(pathname);
  if (match) {
    if (req.method !== "GET") {
      send(res, 405, { error: "Method not allowed" });
      return true;
    }
    const code = normalizeCode(decodeURIComponent(match[1]!));
    if (!isValidCode(code)) {
      send(res, 400, { error: "That doesn't look like a room code." });
      return true;
    }
    const room = store.get(code);
    if (!room) {
      send(res, 404, { error: "No room with that code." });
      return true;
    }
    send(res, 200, { code, peers: room.peers.size });
    return true;
  }

  return false;
}
