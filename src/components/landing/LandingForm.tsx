"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { NAME_MAX_LENGTH, ROOM_CODE_LENGTH } from "../../lib/constants";
import { getLastName, setDisplayName } from "../../lib/identity";
import { ApiError, checkRoom, createRoom } from "../../lib/socket/room-api";
import { isValidCode, normalizeCode, sanitizeName } from "../../lib/validation";
import { Spinner } from "../ui/icons";

const field =
  "h-12 w-full rounded-lg border-2 border-ink bg-white px-3 text-base text-ink placeholder:text-ink-faint";
const primary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-lg border-2 border-ink bg-tack px-5 font-semibold text-ink shadow-[0_3px_0_#14201B] transition active:translate-y-[3px] active:shadow-none hover:bg-tack-hover disabled:cursor-not-allowed disabled:opacity-60";
const secondary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-lg border-2 border-ink bg-white px-5 font-semibold text-ink shadow-[0_3px_0_#14201B] transition active:translate-y-[3px] active:shadow-none hover:bg-vellum-2 disabled:cursor-not-allowed disabled:opacity-60";

export function LandingForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => setName(getLastName()), []);

  const cleanName = () => {
    const n = sanitizeName(name);
    if (!n) {
      setNameError("Enter a name so others can see who you are.");
      return null;
    }
    setNameError(null);
    return n;
  };

  const enter = (roomCode: string, displayName: string) => {
    setDisplayName(displayName);
    router.push(`/room/${roomCode}`);
  };

  const onCreate = async () => {
    setFormError(null);
    setCodeError(null);
    const n = cleanName();
    if (!n) return;
    setBusy("create");
    try {
      const { code: created } = await createRoom();
      enter(created, n);
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : "Couldn't create a room. Try again.");
      setBusy(null);
    }
  };

  const onJoin = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const n = cleanName();
    const normalized = normalizeCode(code);
    if (!isValidCode(normalized)) {
      setCodeError(`Room codes are ${ROOM_CODE_LENGTH} letters and numbers, like K7M2QX.`);
      return;
    }
    setCodeError(null);
    if (!n) return;
    setBusy("join");
    try {
      await checkRoom(normalized);
      enter(normalized, n);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setCodeError("No room with that code. Check it, or start a new room.");
      } else {
        setFormError(err instanceof ApiError ? err.message : "Couldn't join. Try again.");
      }
      setBusy(null);
    }
  };

  return (
    <div className="rounded-2xl border-2 border-ink bg-vellum p-5 shadow-[6px_6px_0_#14201B] sm:p-6">
      <div>
        <label htmlFor="name" className="mb-1.5 block text-sm font-semibold">
          Your name
        </label>
        <input
          id="name"
          className={field}
          value={name}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="nickname"
          placeholder="How should others see you?"
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? "name-error" : undefined}
          onChange={(e) => setName(e.target.value)}
        />
        {nameError && (
          <p id="name-error" className="mt-1.5 text-sm font-medium text-signal">
            {nameError}
          </p>
        )}
      </div>

      <button type="button" className={`${primary} mt-4 w-full`} disabled={busy !== null} onClick={onCreate}>
        {busy === "create" && <Spinner />}
        Start a new room
      </button>

      <div className="my-5 flex items-center gap-3 text-sm text-ink-faint" aria-hidden>
        <span className="h-px flex-1 bg-vellum-line" />
        or join one
        <span className="h-px flex-1 bg-vellum-line" />
      </div>

      <form onSubmit={onJoin} noValidate>
        <label htmlFor="code" className="mb-1.5 block text-sm font-semibold">
          Room code
        </label>
        <div className="flex gap-2">
          <input
            id="code"
            className={`${field} font-semibold uppercase tracking-[0.25em] placeholder:font-normal placeholder:normal-case placeholder:tracking-normal`}
            value={code}
            maxLength={ROOM_CODE_LENGTH + 2}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            placeholder="K7M2QX"
            aria-invalid={Boolean(codeError)}
            aria-describedby={codeError ? "code-error" : undefined}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className={`${secondary} shrink-0`} disabled={busy !== null}>
            {busy === "join" && <Spinner />}
            Join
          </button>
        </div>
        {codeError && (
          <p id="code-error" className="mt-1.5 text-sm font-medium text-signal">
            {codeError}
          </p>
        )}
      </form>

      {formError && (
        <p role="alert" className="mt-4 rounded-lg bg-signal/10 px-3 py-2 text-sm font-medium text-signal">
          {formError}
        </p>
      )}
    </div>
  );
}
