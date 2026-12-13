import { create } from "zustand";
import type { Peer } from "../../types/board";
import type { RoomError } from "../../types/events";

export type ConnectionStatus = "idle" | "connecting" | "connected" | "reconnecting" | "failed";

interface RoomState {
  code: string | null;
  you: Peer | null;
  peers: Record<string, Peer>;
  status: ConnectionStatus;
  /** True once the first snapshot has landed; distinguishes first join from a resync. */
  hasSynced: boolean;
  error: RoomError | null;

  beginJoin: (code: string) => void;
  applySnapshot: (you: Peer, peers: Peer[]) => void;
  upsertPeer: (peer: Peer) => void;
  removePeer: (id: string) => void;
  setStatus: (status: ConnectionStatus) => void;
  fail: (error: RoomError) => void;
  reset: () => void;
}

export const useRoomStore = create<RoomState>()((set) => ({
  code: null,
  you: null,
  peers: {},
  status: "idle",
  hasSynced: false,
  error: null,

  beginJoin: (code) =>
    set({ code, status: "connecting", error: null, hasSynced: false, peers: {}, you: null }),

  applySnapshot: (you, peers) =>
    set({
      you,
      peers: Object.fromEntries(peers.map((p) => [p.id, p])),
      status: "connected",
      hasSynced: true,
      error: null,
    }),

  upsertPeer: (peer) => set((s) => ({ peers: { ...s.peers, [peer.id]: peer } })),

  removePeer: (id) =>
    set((s) => {
      const { [id]: _gone, ...peers } = s.peers;
      void _gone;
      return { peers };
    }),

  setStatus: (status) => set({ status }),
  fail: (error) => set({ status: "failed", error }),
  reset: () =>
    set({ code: null, you: null, peers: {}, status: "idle", hasSynced: false, error: null }),
}));
