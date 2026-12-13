/**
 * End-to-end socket smoke test. Start the server first (`npm run dev` or `npm start`),
 * then run `npm run smoke`. Set BASE_URL if it isn't on localhost:3000.
 */
import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  JoinAck,
  ServerToClientEvents,
} from "../src/types/events";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
type C = Socket<ServerToClientEvents, ClientToServerEvents>;

let failures = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function connect(): Promise<C> {
  const s: C = io(BASE, { transports: ["websocket"], reconnection: false });
  return new Promise((resolve, reject) => {
    s.once("connect", () => resolve(s));
    s.once("connect_error", reject);
  });
}

function once<E extends keyof ServerToClientEvents>(
  s: C,
  event: E,
  timeout = 1500,
): Promise<Parameters<ServerToClientEvents[E]>[0] | null> {
  return new Promise((resolve) => {
    const t = setTimeout(() => {
      s.off(event as never, handler as never);
      resolve(null);
    }, timeout);
    const handler = (payload: Parameters<ServerToClientEvents[E]>[0]) => {
      clearTimeout(t);
      resolve(payload);
    };
    s.once(event as never, handler as never);
  });
}

const join = (s: C, code: string, name: string, clientId: string) =>
  new Promise<JoinAck>((resolve) => s.emit("room:join", { code, name, clientId }, resolve));

async function main() {
  const res = await fetch(`${BASE}/api/rooms`, { method: "POST" });
  const { code } = (await res.json()) as { code: string };
  check("POST /api/rooms returns a 6-char code", res.status === 201 && /^[A-Z2-9]{6}$/.test(code), code);

  const lookup = await fetch(`${BASE}/api/rooms/${code.toLowerCase()}`);
  check("GET /api/rooms/:code is case-insensitive", lookup.status === 200);
  check("GET unknown code -> 404", (await fetch(`${BASE}/api/rooms/ZZZZZZ`)).status === 404);
  check("GET malformed code -> 400", (await fetch(`${BASE}/api/rooms/hi`)).status === 400);

  const a = await connect();
  const b = await connect();

  const bad = await join(a, "ZZZZZZ", "Ada", "client-aaaaaaaa");
  check("join unknown room is rejected", !bad.ok && bad.error.code === "room_not_found");
  const badName = await join(a, code, "   ", "client-aaaaaaaa");
  check("join with blank name is rejected", !badName.ok && badName.error.code === "bad_payload");

  const joinA = await join(a, code, "Ada", "client-aaaaaaaa");
  check("A joins and gets an empty snapshot", joinA.ok && joinA.snapshot.objects.length === 0);

  const presenceP = once(a, "presence:join");
  const joinB = await join(b, code, "Ben", "client-bbbbbbbb");
  const presence = await presenceP;
  check("A sees B join", presence?.name === "Ben");
  check(
    "peers get distinct colours",
    joinA.ok && joinB.ok && joinA.snapshot.you.color !== joinB.snapshot.you.color,
  );

  // object:create -> other peer
  const createdP = once(b, "object:create");
  a.emit("object:create", {
    object: { id: "note-0001-aaaa", kind: "sticky", x: 10, y: 20, w: 200, h: 180, text: "hi", color: "#FFD84D", z: 1 },
  });
  const created = await createdP;
  check("B receives object:create", created?.object.id === "note-0001-aaaa" && created.object.by === "client-aaaaaaaa");

  // object:update is a patch, not a full replace
  const updatedP = once(a, "object:update");
  b.emit("object:update", { id: "note-0001-aaaa", patch: { x: 300 } });
  const updated = await updatedP;
  check(
    "A receives only the patched field",
    updated?.patch.x === 300 && Object.keys(updated.patch).length === 1 && updated.rev === 2,
  );

  // invalid patch is dropped (no broadcast)
  const nopeP = once(a, "object:update", 400);
  b.emit("object:update", { id: "note-0001-aaaa", patch: { w: -5 } as never });
  check("invalid patch is dropped", (await nopeP) === null);

  // cursor
  const curP = once(b, "cursor:move");
  a.emit("cursor:move", { x: 5, y: 6 });
  const cur = await curP;
  check("cursor:move relays with sender id", cur?.id === "client-aaaaaaaa" && cur.x === 5);

  // late joiner gets a snapshot reflecting merged state
  const c = await connect();
  const joinC = await join(c, code, "Cleo", "client-cccccccc");
  const note = joinC.ok ? joinC.snapshot.objects.find((o) => o.id === "note-0001-aaaa") : undefined;
  check("late joiner snapshot has merged object", note?.x === 300 && note.y === 20 && joinC.ok && joinC.snapshot.peers.length === 3);

  // reconnect within grace keeps colour and doesn't announce a leave
  const colourBefore = joinB.ok ? joinB.snapshot.you.color : "";
  const leaveP = once(a, "presence:leave", 1200);
  b.disconnect();
  await sleep(300);
  const b2 = await connect();
  const rejoin = await join(b2, code, "Ben", "client-bbbbbbbb");
  check("reconnect keeps colour", rejoin.ok && rejoin.snapshot.you.color === colourBefore);
  check("reconnect inside grace window emits no leave", (await leaveP) === null);

  // delete
  const delP = once(c, "object:delete");
  a.emit("object:delete", { id: "note-0001-aaaa" });
  check("object:delete is broadcast", (await delP)?.id === "note-0001-aaaa");

  // leave is immediate
  const gone = once(a, "presence:leave", 1500);
  c.emit("room:leave");
  check("explicit leave is announced immediately", (await gone)?.id === "client-cccccccc");

  // disconnect without leaving is announced after the grace window
  const slowLeave = once(a, "presence:leave", 6000);
  b2.disconnect();
  check("dropped peer is announced after grace", (await slowLeave)?.id === "client-bbbbbbbb");

  a.disconnect();
  c.disconnect();
  console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
