import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";
import { handleApi } from "./api";
import { env } from "./env";
import { RoomStore } from "./rooms";
import { registerSocketHandlers, type IO } from "./sockets";

async function main() {
  const app = next({ dev: env.dev, hostname: env.host, port: env.port });
  const handle = app.getRequestHandler();
  await app.prepare();

  const store = new RoomStore(env.maxRooms);

  const httpServer = createServer((req, res) => {
    if (handleApi(req, res, store)) return;
    void handle(req, res);
  });

  const io: IO = new Server(httpServer, {
    cors: env.corsOrigins.length ? { origin: env.corsOrigins } : undefined,
    // Cursor/drag bursts are tiny; this just guards against abusive payloads.
    maxHttpBufferSize: 64 * 1024,
  });
  registerSocketHandlers(io, store);

  const sweeper = setInterval(() => {
    const removed = store.sweep(env.roomTtlMs);
    if (removed) console.log(`[rooms] swept ${removed} empty room(s), ${store.size} remaining`);
  }, 60_000);
  sweeper.unref();

  httpServer.listen(env.port, env.host, () => {
    console.log(`> Tack ready on http://localhost:${env.port} (${env.dev ? "dev" : "production"})`);
  });

  const shutdown = () => {
    console.log("Shutting down…");
    clearInterval(sweeper);
    void io.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
