// Shared by client and server: the server never trusts the client, and the
// client uses the same rules to give early feedback.
import type { NewObject, ObjectPatch } from "../types/board";
import type { JoinPayload } from "../types/events";
import {
  MAX_SIZE,
  MIN_SIZE,
  NAME_MAX_LENGTH,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  TEXT_MAX_LENGTH,
  WORLD_LIMIT,
} from "./constants";

const CODE_RE = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);
const ID_RE = /^[A-Za-z0-9_-]{8,40}$/;
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Uppercase and drop anything that isn't a letter or digit. Safe for pasted codes like "abc-234". */
export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidCode(code: unknown): code is string {
  return typeof code === "string" && CODE_RE.test(code);
}

export function isValidId(id: unknown): id is string {
  return typeof id === "string" && ID_RE.test(id);
}

export function sanitizeName(input: unknown): string | null {
  if (typeof input !== "string") return null;
  // eslint-disable-next-line no-control-regex
  const cleaned = input.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, NAME_MAX_LENGTH);
}

function num(v: unknown, min: number, max: number): number | null {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null;
}

export function parseJoin(raw: unknown): JoinPayload | null {
  if (!isRecord(raw)) return null;
  const code = typeof raw.code === "string" ? normalizeCode(raw.code) : "";
  const name = sanitizeName(raw.name);
  if (!isValidCode(code) || !name || !isValidId(raw.clientId)) return null;
  return { code, name, clientId: raw.clientId };
}

export function parseNewObject(raw: unknown): NewObject | null {
  if (!isRecord(raw)) return null;
  const { id, kind, text, color } = raw;
  if (!isValidId(id)) return null;
  if (kind !== "sticky" && kind !== "rect") return null;
  const x = num(raw.x, -WORLD_LIMIT, WORLD_LIMIT);
  const y = num(raw.y, -WORLD_LIMIT, WORLD_LIMIT);
  const w = num(raw.w, MIN_SIZE, MAX_SIZE);
  const h = num(raw.h, MIN_SIZE, MAX_SIZE);
  const z = num(raw.z, 0, 1e9);
  if (x === null || y === null || w === null || h === null || z === null) return null;
  if (typeof color !== "string" || !COLOR_RE.test(color)) return null;
  const safeText = typeof text === "string" ? text.slice(0, TEXT_MAX_LENGTH) : "";
  return { id, kind, x, y, w, h, z, color, text: safeText };
}

/** Returns null if the patch is empty or any known field is invalid. Unknown fields are ignored. */
export function parsePatch(raw: unknown): ObjectPatch | null {
  if (!isRecord(raw)) return null;
  const patch: ObjectPatch = {};
  for (const key of ["x", "y"] as const) {
    if (key in raw) {
      const v = num(raw[key], -WORLD_LIMIT, WORLD_LIMIT);
      if (v === null) return null;
      patch[key] = v;
    }
  }
  for (const key of ["w", "h"] as const) {
    if (key in raw) {
      const v = num(raw[key], MIN_SIZE, MAX_SIZE);
      if (v === null) return null;
      patch[key] = v;
    }
  }
  if ("z" in raw) {
    const v = num(raw.z, 0, 1e9);
    if (v === null) return null;
    patch.z = v;
  }
  if ("text" in raw) {
    if (typeof raw.text !== "string") return null;
    patch.text = raw.text.slice(0, TEXT_MAX_LENGTH);
  }
  if ("color" in raw) {
    if (typeof raw.color !== "string" || !COLOR_RE.test(raw.color)) return null;
    patch.color = raw.color;
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

export function parseCursor(raw: unknown): { x: number; y: number } | null {
  if (!isRecord(raw)) return null;
  const x = num(raw.x, -WORLD_LIMIT, WORLD_LIMIT);
  const y = num(raw.y, -WORLD_LIMIT, WORLD_LIMIT);
  return x === null || y === null ? null : { x, y };
}
