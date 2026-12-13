import { create } from "zustand";
import type { BoardObject, ObjectPatch, Tool, Viewport } from "../../types/board";
import { INITIAL_VIEWPORT } from "../geometry";

/**
 * Local board state only. This store knows nothing about sockets: the socket layer feeds
 * it remote changes, and `lib/actions.ts` pairs local changes with outbound events.
 */

// Objects the local user is dragging/resizing right now. Remote geometry for these is
// ignored so someone else's stale packet can't yank an object out from under your cursor.
const held = new Set<string>();
export const holdObject = (id: string) => held.add(id);
export const releaseObject = (id: string) => held.delete(id);
export const releaseAll = () => held.clear();

const GEOMETRY_KEYS = ["x", "y", "w", "h"] as const;

function sortedIds(objects: Record<string, BoardObject>): string[] {
  return Object.values(objects)
    .sort((a, b) => a.z - b.z || (a.id < b.id ? -1 : 1))
    .map((o) => o.id);
}

interface BoardState {
  objects: Record<string, BoardObject>;
  /** Paint order. Only changes on create/delete/z-change, never during a drag. */
  ids: string[];
  selectedId: string | null;
  editingId: string | null;
  tool: Tool;
  viewport: Viewport;

  setSnapshot: (objects: BoardObject[]) => void;
  addLocal: (object: BoardObject) => void;
  patchLocal: (id: string, patch: ObjectPatch, opts?: { remote?: boolean }) => void;
  removeLocal: (id: string) => void;
  select: (id: string | null) => void;
  setEditing: (id: string | null) => void;
  setTool: (tool: Tool) => void;
  setViewport: (viewport: Viewport) => void;
  maxZ: () => number;
  reset: () => void;
}

export const useBoardStore = create<BoardState>()((set, get) => ({
  objects: {},
  ids: [],
  selectedId: null,
  editingId: null,
  tool: "select",
  viewport: INITIAL_VIEWPORT,

  setSnapshot: (list) =>
    set((s) => {
      const objects = Object.fromEntries(list.map((o) => [o.id, o]));
      return {
        objects,
        ids: sortedIds(objects),
        selectedId: s.selectedId && objects[s.selectedId] ? s.selectedId : null,
        editingId: s.editingId && objects[s.editingId] ? s.editingId : null,
      };
    }),

  addLocal: (object) =>
    set((s) => {
      const objects = { ...s.objects, [object.id]: object };
      return { objects, ids: sortedIds(objects) };
    }),

  patchLocal: (id, patch, opts) =>
    set((s) => {
      const current = s.objects[id];
      if (!current) return s;
      let effective = patch;
      if (opts?.remote && held.has(id)) {
        effective = { ...patch };
        for (const key of GEOMETRY_KEYS) delete effective[key];
        if (Object.keys(effective).length === 0) return s;
      }
      const next = { ...current, ...effective };
      const objects = { ...s.objects, [id]: next };
      return next.z !== current.z ? { objects, ids: sortedIds(objects) } : { objects };
    }),

  removeLocal: (id) =>
    set((s) => {
      if (!s.objects[id]) return s;
      const { [id]: _removed, ...objects } = s.objects;
      void _removed;
      held.delete(id);
      return {
        objects,
        ids: s.ids.filter((x) => x !== id),
        selectedId: s.selectedId === id ? null : s.selectedId,
        editingId: s.editingId === id ? null : s.editingId,
      };
    }),

  select: (id) => set({ selectedId: id }),
  setEditing: (id) => set({ editingId: id }),
  setTool: (tool) => set({ tool }),
  setViewport: (viewport) => set({ viewport }),
  maxZ: () => {
    const { objects, ids } = get();
    const top = ids[ids.length - 1];
    return top ? objects[top]!.z : 0;
  },
  reset: () => {
    held.clear();
    set({
      objects: {},
      ids: [],
      selectedId: null,
      editingId: null,
      tool: "select",
      viewport: INITIAL_VIEWPORT,
    });
  },
}));
