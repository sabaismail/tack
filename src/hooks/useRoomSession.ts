"use client";

import { useEffect } from "react";
import { clearPending } from "../lib/actions";
import { startSession, stopSession } from "../lib/socket/session";

/** Joins on mount, leaves on unmount. All socket details stay in lib/socket. */
export function useRoomSession(code: string, name: string) {
  useEffect(() => {
    startSession(code, name);
    return () => {
      clearPending();
      stopSession();
    };
  }, [code, name]);
}
