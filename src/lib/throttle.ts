import type { ObjectPatch } from "../types/board";

/** Leading + trailing throttle. The last call is never lost. */
export function throttle<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let last = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: A | null = null;

  const run = () => {
    timer = null;
    last = Date.now();
    if (pending) {
      const args = pending;
      pending = null;
      fn(...args);
    }
  };

  const throttled = (...args: A) => {
    pending = args;
    const wait = ms - (Date.now() - last);
    if (wait <= 0) {
      if (timer) clearTimeout(timer);
      run();
    } else if (!timer) {
      timer = setTimeout(run, wait);
    }
  };
  return throttled;
}

/**
 * Coalesces per-object patches. A drag produces a patch on every pointermove; we merge
 * them (later fields win) and emit at most one `object:update` per object per interval.
 */
export function createPatchBatcher(emit: (id: string, patch: ObjectPatch) => void, ms: number) {
  const pending = new Map<string, ObjectPatch>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = (id?: string) => {
    if (id !== undefined) {
      const patch = pending.get(id);
      if (patch) {
        pending.delete(id);
        emit(id, patch);
      }
    } else {
      for (const [key, patch] of pending) emit(key, patch);
      pending.clear();
    }
    if (pending.size === 0 && timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  return {
    push(id: string, patch: ObjectPatch) {
      pending.set(id, { ...pending.get(id), ...patch });
      if (!timer) {
        timer = setTimeout(() => {
          timer = null;
          flush();
        }, ms);
      }
    },
    flush,
    drop(id: string) {
      pending.delete(id);
    },
    clear() {
      pending.clear();
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}
