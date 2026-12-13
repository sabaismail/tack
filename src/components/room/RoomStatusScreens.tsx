"use client";

import Link from "next/link";
import { Spinner, TackMark } from "../ui/icons";

export function ConnectingOverlay({ code }: { code: string }) {
  return (
    <div
      role="status"
      className="absolute inset-0 z-30 grid place-items-center bg-mat/95 p-6 text-center text-vellum"
    >
      <div className="flex flex-col items-center gap-3">
        <Spinner className="h-7 w-7" />
        <p className="text-lg font-semibold">Joining room {code}…</p>
        <p className="text-sm text-vellum/70">Loading the board.</p>
      </div>
    </div>
  );
}

export function RoomErrorScreen({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="grid min-h-dvh place-items-center bg-mat p-5">
      <div
        role="alert"
        className="w-full max-w-sm rounded-2xl border-2 border-ink bg-vellum p-6 shadow-[6px_6px_0_#14201B]"
      >
        <TackMark size={28} />
        <h1 className="mt-3 text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-ink-soft">{message}</p>
        <div className="mt-5 flex gap-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="h-11 flex-1 rounded-lg border-2 border-ink bg-tack font-semibold shadow-[0_3px_0_#14201B] hover:bg-tack-hover active:translate-y-[3px] active:shadow-none"
            >
              Try again
            </button>
          )}
          <Link
            href="/"
            className="grid h-11 flex-1 place-items-center rounded-lg border-2 border-ink bg-white font-semibold shadow-[0_3px_0_#14201B] hover:bg-vellum-2 active:translate-y-[3px] active:shadow-none"
          >
            Back to start
          </Link>
        </div>
      </div>
    </div>
  );
}
