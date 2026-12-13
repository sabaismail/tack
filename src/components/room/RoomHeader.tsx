"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRoomStore } from "../../lib/store/room-store";
import { toast } from "../../lib/store/toast-store";
import { CheckIcon, LinkIcon, TackMark } from "../ui/icons";
import { PresenceStack } from "./PresenceStack";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API needs a secure context; fall back for http LAN demos.
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyLinkButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async () => {
    const ok = await copyText(`${window.location.origin}/room/${code}`);
    if (!ok) return toast.error("Couldn't copy. Copy the link from the address bar instead.");
    toast.success("Link copied");
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 items-center gap-2 rounded-lg border border-vellum-line bg-white px-3 text-sm font-semibold text-ink hover:bg-vellum-2"
    >
      {copied ? <CheckIcon width={16} height={16} /> : <LinkIcon width={16} height={16} />}
      <span className="max-sm:sr-only">{copied ? "Copied" : "Copy link"}</span>
    </button>
  );
}

function ConnectionChip() {
  const status = useRoomStore((s) => s.status);
  const live = status === "connected";
  return (
    <span className="hidden items-center gap-2 text-sm text-ink-soft lg:inline-flex" role="status">
      <span
        className={`h-2 w-2 rounded-full ${live ? "bg-[#2FA36B]" : "animate-pulse bg-tack"}`}
        aria-hidden
      />
      {live ? "Live" : "Reconnecting"}
    </span>
  );
}

export function RoomHeader({ code }: { code: string }) {
  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-3 border-b border-vellum-line bg-vellum px-3 sm:px-4">
      <Link
        href="/"
        className="flex items-center gap-2 text-lg font-semibold tracking-tight"
        aria-label="Leave room and return to the start page"
      >
        <TackMark />
        <span className="max-sm:sr-only">Tack</span>
      </Link>
      <span className="h-6 w-px bg-vellum-line" aria-hidden />
      <div
        className="rounded-lg bg-vellum-2 px-3 py-1.5 text-base font-semibold tabular-nums tracking-[0.16em]"
        title="Room code"
        aria-label={`Room code ${code.split("").join(" ")}`}
      >
        {code}
      </div>
      <CopyLinkButton code={code} />
      <div className="ml-auto flex items-center gap-4">
        <ConnectionChip />
        <PresenceStack />
        <Link
          href="/"
          className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold text-ink-soft hover:bg-vellum-2 hover:text-ink"
        >
          Leave
        </Link>
      </div>
    </header>
  );
}
