export type ObjectKind = "sticky" | "rect";

export type Tool = "select" | "sticky" | "rect";

export interface BoardObject {
  id: string;
  kind: ObjectKind;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  color: string;
  /** Paint order. Higher is in front. */
  z: number;
  /** Server-side revision, bumped on every accepted patch. */
  rev: number;
  /** Peer id of the creator. */
  by: string;
}

/** What a client sends when creating an object; the server adds rev + by. */
export type NewObject = Omit<BoardObject, "rev" | "by">;

/** Fields that can change after creation. Each field is last-write-wins. */
export type ObjectPatch = Partial<Pick<BoardObject, "x" | "y" | "w" | "h" | "text" | "color" | "z">>;

export interface Peer {
  id: string;
  name: string;
  color: string;
}

export interface RoomSnapshot {
  code: string;
  objects: BoardObject[];
  peers: Peer[];
  you: Peer;
}

export interface Viewport {
  /** Screen-space offset of the world origin, in px. */
  x: number;
  y: number;
  zoom: number;
}
