import { randomInt } from "node:crypto";
import type { BoardObject, NewObject, ObjectPatch, Peer, RoomSnapshot } from "../src/types/board";
import {
  MAX_OBJECTS_PER_ROOM,
  PEER_COLORS,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
} from "../src/lib/constants";

export interface PeerEntry {
  peer: Peer;
  /** null while the peer is inside the reconnect grace window. */
  socketId: string | null;
  leaveTimer: NodeJS.Timeout | null;
}

/** One board. Authoritative copy of the objects; the server never renders anything. */
export class Room {
  readonly objects = new Map<string, BoardObject>();
  readonly peers = new Map<string, PeerEntry>();
  lastActive = Date.now();

  constructor(readonly code: string) {}

  touch() {
    this.lastActive = Date.now();
  }

  pickColor(): string {
    const used = new Set([...this.peers.values()].map((e) => e.peer.color));
    return PEER_COLORS.find((c) => !used.has(c)) ?? PEER_COLORS[this.peers.size % PEER_COLORS.length]!;
  }

  addObject(input: NewObject, by: string): BoardObject | null {
    if (this.objects.has(input.id) || this.objects.size >= MAX_OBJECTS_PER_ROOM) return null;
    const object: BoardObject = { ...input, rev: 1, by };
    this.objects.set(object.id, object);
    return object;
  }

  /** Per-field last-write-wins: whatever arrives last overwrites just the fields it names. */
  patchObject(id: string, patch: ObjectPatch): { rev: number } | null {
    const current = this.objects.get(id);
    if (!current) return null;
    const next: BoardObject = { ...current, ...patch, rev: current.rev + 1 };
    this.objects.set(id, next);
    return { rev: next.rev };
  }

  removeObject(id: string): boolean {
    return this.objects.delete(id);
  }

  snapshot(you: Peer): RoomSnapshot {
    return {
      code: this.code,
      objects: [...this.objects.values()],
      peers: [...this.peers.values()].map((e) => e.peer),
      you,
    };
  }
}

export class RoomStore {
  private readonly rooms = new Map<string, Room>();

  constructor(private readonly maxRooms: number) {}

  get size() {
    return this.rooms.size;
  }

  get(code: string): Room | undefined {
    return this.rooms.get(code);
  }

  create(): Room | null {
    if (this.rooms.size >= this.maxRooms) return null;
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = "";
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
        code += ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) {
        const room = new Room(code);
        this.rooms.set(code, room);
        return room;
      }
    }
    return null;
  }

  /** Drop rooms that nobody is in and nobody has touched for `ttlMs`. */
  sweep(ttlMs: number): number {
    const now = Date.now();
    let removed = 0;
    for (const [code, room] of this.rooms) {
      if (room.peers.size === 0 && now - room.lastActive > ttlMs) {
        this.rooms.delete(code);
        removed++;
      }
    }
    return removed;
  }
}
