import { create } from "zustand";

interface CursorPos {
  x: number;
  y: number;
}

/**
 * Remote cursor positions live in their own store so a 20 Hz stream of cursor events
 * only re-renders the one <RemoteCursor> subscribed to that peer, never the board.
 */
interface CursorState {
  positions: Record<string, CursorPos>;
  set: (id: string, x: number, y: number) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export const useCursorStore = create<CursorState>()((set) => ({
  positions: {},
  set: (id, x, y) => set((s) => ({ positions: { ...s.positions, [id]: { x, y } } })),
  remove: (id) =>
    set((s) => {
      const { [id]: _gone, ...positions } = s.positions;
      void _gone;
      return { positions };
    }),
  clear: () => set({ positions: {} }),
}));
