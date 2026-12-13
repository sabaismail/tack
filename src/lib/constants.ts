// Shared by client and server. Keep this file free of browser/Node-only imports.
import type { ObjectKind } from "../types/board";

// No 0/O/1/I so codes survive being read aloud.
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 6;

export const NAME_MAX_LENGTH = 24;
export const TEXT_MAX_LENGTH = 400;

export const MAX_OBJECTS_PER_ROOM = 500;
export const MAX_PEERS_PER_ROOM = 25;
export const WORLD_LIMIT = 50_000;
export const MIN_SIZE = 48;
export const MAX_SIZE = 2000;

export const DEFAULT_SIZE: Record<ObjectKind, { w: number; h: number }> = {
  sticky: { w: 200, h: 180 },
  rect: { w: 220, h: 140 },
};

export const STICKY_COLORS = ["#FFD84D", "#FF9EB5", "#8ED7F5", "#B5E86B", "#FFB26B"];
export const RECT_COLORS = ["#F4F6F4", "#FFE9A8", "#CDEBDD", "#BFE3F7", "#F8C9C0"];
export const DEFAULT_COLOR: Record<ObjectKind, string> = {
  sticky: STICKY_COLORS[0]!,
  rect: RECT_COLORS[0]!,
};

// Bright enough to read on the green mat; label text on them is dark ink.
export const PEER_COLORS = [
  "#FF6B4A",
  "#4CC2FF",
  "#FF9FC4",
  "#FFD23F",
  "#C3A6FF",
  "#B8F04A",
  "#FF9F43",
  "#7EF0E0",
];

export const ZOOM_MIN = 0.25;
export const ZOOM_MAX = 3;

// Client emit cadence (ms). Cursors are lossy and cheap; drags and text are coalesced.
export const CURSOR_EMIT_INTERVAL_MS = 50;
export const PATCH_EMIT_INTERVAL_MS = 33;

// How long a dropped peer stays in the presence list before we announce they left.
export const PEER_GRACE_MS = 4000;
