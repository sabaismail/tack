const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const env = {
  dev: process.env.NODE_ENV !== "production",
  port: num(process.env.PORT, 3000),
  host: process.env.HOST ?? "0.0.0.0",
  roomTtlMs: num(process.env.ROOM_TTL_MINUTES, 60) * 60_000,
  maxRooms: 1000,
  corsOrigins: (process.env.CORS_ORIGIN ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};
