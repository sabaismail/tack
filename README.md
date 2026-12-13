# Tack

A small real-time collaborative whiteboard. Create a room, share the six-character code, and everyone in it edits the same board at once: sticky notes, rectangles, live cursors, presence, zoom and pan.

Built with **Next.js 14 (App Router) + TypeScript + Tailwind** on the front and **Socket.IO** on a custom Node server. The board renders as plain **SVG**.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000  (Next dev + Socket.IO in one process)
```

Production:

```bash
npm run build
npm start            # PORT, HOST, ROOM_TTL_MINUTES: see .env.example
```

Docker: `docker build -t tack . && docker run -p 3000:3000 tack`

Other scripts: `npm run typecheck`, and `npm run smoke` (socket-level test, needs a running server; set `BASE_URL` if it isn't on :3000).

## Try it with two windows

1. Open `http://localhost:3000`, enter a name (say *Maya*), click **Start a new room**.
2. Click **Copy link**, then open it in a second window. Use a private window, or a different browser, so you get a second identity. (Identity is per tab, so a normal second tab also works.)
3. Enter another name (*Dev*). The first window toasts "Dev joined" and the avatar stack updates.
4. In either window: double-click the canvas (or press `N`, click) to drop a sticky note and type. Press `R` and drag to draw a rectangle. Drag, resize from the corners, recolour from the floating bar.
5. Move your mouse in one window and watch the named, coloured cursor in the other.
6. Scroll to pan, Ctrl/Cmd + scroll (or pinch) to zoom, `0` resets zoom, the fit button frames the whole board.
7. **Test reconnect:** in one window open DevTools → Network and tick *Offline* (Socket.IO notices within its ping timeout, about 45 s; closing the tab's connection is faster). A "Connection lost" banner appears and the tools disable. Make an edit in the other window, then untick *Offline*. The banner clears, a toast says the board resynced, and the missed edit appears.

| Key | Action |
| --- | --- |
| `V` / `N` / `R` | Select / sticky note / rectangle |
| `Delete` / `Backspace` | Delete selected |
| `Ctrl/Cmd + D` | Duplicate selected |
| `+` `-` `0` | Zoom in / out / reset |
| `Esc` | Stop editing, clear selection |

## Architecture

```
Browser                                     Node process (server/index.ts)
┌────────────────────────────────┐          ┌───────────────────────────────────┐
│ components/  (SVG canvas, UI)  │          │ Next.js request handler           │
│   ▲ subscribe to slices        │          │ REST: POST /api/rooms, GET /:code │
│ lib/store/   board · room ·    │          │ Socket.IO: sockets.ts             │
│              cursor · toast    │  ◄────►  │   validate → rate-limit → apply   │
│   ▲ writes remote changes      │ events   │   → broadcast to the room         │
│ lib/socket/  session.ts (only  │          │ rooms.ts: Map<code, Room>         │
│              inbound writer)   │          │   objects Map + peers Map         │
│ lib/actions.ts  optimistic     │          └───────────────────────────────────┘
│   apply + emit (only outbound) │
└────────────────────────────────┘
```

**Rooms.** `POST /api/rooms` mints a code (6 chars from an alphabet without `0/O/1/I`). Joining an unknown code returns `room_not_found`, so a typo never silently creates a new board. A room holds an authoritative `Map<id, BoardObject>` and its peers. Empty rooms are swept after `ROOM_TTL_MINUTES`. The REST endpoints live on the custom server, not in Next route handlers, so they share the same in-memory store as the sockets.

**Events** (typed once in `src/types/events.ts`, imported by both sides):

| Event | Direction | Payload |
| --- | --- | --- |
| `room:join` (with ack) | C → S | `{code, name, clientId}`; ack returns a full snapshot |
| `object:create` | both | the new object |
| `object:update` | both | `{id, patch}` plus `rev` on the way back out |
| `object:delete` | both | `{id}` |
| `cursor:move` | both | `{x, y}` in world coordinates (server adds the sender id) |
| `presence:join` / `presence:leave` | S → C | peer / id |
| `room:error` | S → C | `{code, message}` |

**State sync.** The snapshot is sent only in the join ack, on first join and on every reconnect. Everything else is an operation: a patch naming only the fields that changed. Nothing ever replaces the whole board.

**Client state.** Three zustand stores with hard boundaries. `board-store` holds objects, selection, tool and viewport. `cursor-store` holds remote cursor positions, kept separate so a 20 Hz cursor stream cannot re-render the board. `room-store` holds identity, peers and connection status. `lib/socket/session.ts` is the only code that writes remote data into stores, and `lib/actions.ts` is the only code that pairs a local change with an emit. Components never touch the socket.

**Rendering.** One `memo`'d component per object, each subscribed to just its own record. Dragging one note re-renders that note (and the selection outline). Pan and zoom are a single `transform` on one wrapper, and the grid is a CSS background, so neither costs DOM work per object. Remote cursors live in the same transformed layer, each subscribed to only its own position.

**Reconnect.** Socket.IO reconnects with backoff. On drop, a banner appears and editing pauses (emitters are no-ops, tools disable). On reconnect the client re-sends `room:join` with the same `clientId`, gets a fresh snapshot, and replaces local state. A dropped peer stays in the presence list for 4 s before `presence:leave` fires, so a quick reconnect doesn't flash a leave/join toast, and keeps its colour.

## Conflict strategy

Per-field last-write-wins, ordered by arrival at the server. The server applies each patch to the stored object and bumps `rev`. Two people moving the same note: the last position wins. One person moving while another recolours: both apply, because they touch different fields. Edits to an object someone just deleted are dropped. Two people typing in the same note: last keystroke batch wins, which is why the spec excludes collaborative text. Deliberately no CRDT/OT in v1.

Two details keep it feeling right:

- **Held objects.** While you drag or resize an object, incoming remote *geometry* for it is ignored locally (other fields still apply), so a stale packet can't yank it from under your cursor. Your final position is committed on pointer-up.
- **Create is idempotent by client id.** The client generates the object id, so its optimistic copy and the server's are the same object. If the server rejects it (board full), it tells the sender to roll it back.

## Performance notes

- Drag patches are coalesced per object and emitted at most every ~33 ms; the local store updates on every pointer move.
- Cursor events are throttled to 50 ms, sent as `volatile` (dropped rather than queued when the connection is struggling), and rate-limited server-side.
- The server validates every payload (shared `validation.ts`), caps rooms (25 people, 500 objects), and applies token-bucket limits per socket and per IP for room creation.
- Remote motion is smoothed with a 90 ms CSS transition that is switched off while you are dragging.

## Folder map

```
server/          index.ts (Next + Socket.IO), sockets.ts, rooms.ts, api.ts, rate-limit.ts
src/types/       board.ts, events.ts            shared client/server types
src/lib/         constants, validation (shared) · actions, geometry, throttle, identity
src/lib/store/   board-store, cursor-store, room-store, toast-store
src/lib/socket/  client (singleton), session (lifecycle + inbound), emitters, room-api
src/hooks/       useRoomSession, useCanvasInteractions, useShortcuts
src/components/  landing/ · room/ (Canvas, objects, toolbar, header, cursors…) · ui/
scripts/smoke.ts socket-level end-to-end check
```

## Interview talking points

- **Why operations, not snapshots?** Bandwidth scales with what changed, not board size, and concurrent edits to different fields merge for free. Snapshots are reserved for join/resync, where a wholesale replace is exactly what heals divergence.
- **Why per-field LWW instead of a CRDT?** The data is a set of independent records with small scalar fields, so LWW converges and is trivial to reason about. The cost is lost text merges and "last mover wins" on geometry, and I'd name that trade-off out loud. Server arrival order is the tiebreaker, which is why a single authoritative server is simple here.
- **Optimistic UI.** Local state changes first; the network is fire-and-forget for patches, with the server as the authority only when it disagrees (create rejected). Held-object logic prevents the one visible failure mode, the echo fighting your drag.
- **Render isolation.** Separate stores per update frequency (cursors ≫ objects ≫ room), per-object selectors, one transform for the viewport. That is what keeps cursor traffic off the object components.
- **Reconnect correctness.** Stable `clientId` per tab, grace period for presence, snapshot-on-join as the single resync path.
- **Security basics.** Validation on codes, names, coordinates and sizes; text length caps; rate limits; message size cap; no trust in client-supplied authorship (`by` is set by the server).

## Known limits and next steps

- Rooms are **in memory on one instance**: a restart clears boards. To scale out, add the Socket.IO Redis adapter plus a persisted room store (and sticky sessions).
- No undo/redo. With per-object revs this is a natural next step (local inverse patches).
- Reconnect resyncs by replacing local state, so an edit made in the same instant the connection drops can be lost. A fix is to queue unacked ops and replay them after the snapshot.
- No accessibility story for the canvas beyond keyboard shortcuts and labelled controls; objects are not keyboard-focusable yet.
