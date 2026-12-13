"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { NAME_MAX_LENGTH } from "../../lib/constants";
import { getLastName } from "../../lib/identity";
import { sanitizeName } from "../../lib/validation";
import { TackMark } from "../ui/icons";

/** Shown when someone opens a room link directly and hasn't picked a name in this tab yet. */
export function NameDialog({ code, onSubmit }: { code: string; onSubmit: (name: string) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(getLastName());
    ref.current?.focus();
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = sanitizeName(name);
    if (!clean) return setError("Enter a name so others can see who you are.");
    onSubmit(clean);
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-mat p-5">
      <form
        onSubmit={submit}
        noValidate
        className="w-full max-w-sm rounded-2xl border-2 border-ink bg-vellum p-6 shadow-[6px_6px_0_#14201B]"
      >
        <div className="mb-4 flex items-center gap-2">
          <TackMark />
          <span className="font-semibold">Tack</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Join room {code}</h1>
        <p className="mt-1 text-ink-soft">Pick a name for the others to see on your cursor.</p>
        <label htmlFor="join-name" className="mb-1.5 mt-5 block text-sm font-semibold">
          Your name
        </label>
        <input
          id="join-name"
          ref={ref}
          value={name}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="nickname"
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "join-name-error" : undefined}
          className="h-12 w-full rounded-lg border-2 border-ink bg-white px-3 text-base"
        />
        {error && (
          <p id="join-name-error" className="mt-1.5 text-sm font-medium text-signal">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="mt-5 h-12 w-full rounded-lg border-2 border-ink bg-tack font-semibold shadow-[0_3px_0_#14201B] transition hover:bg-tack-hover active:translate-y-[3px] active:shadow-none"
        >
          Join room
        </button>
      </form>
    </div>
  );
}
