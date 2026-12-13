import { randomId } from "./ids";

// sessionStorage, not localStorage: each tab is its own person, which is what makes
// "open two windows" a faithful demo. localStorage only remembers the last name typed.
const CLIENT_ID_KEY = "tack.clientId";
const SESSION_NAME_KEY = "tack.name";
const LAST_NAME_KEY = "tack.lastName";

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export function getClientId(): string {
  return safe(() => {
    let id = sessionStorage.getItem(CLIENT_ID_KEY);
    if (!id) {
      id = `p-${randomId(16)}`;
      sessionStorage.setItem(CLIENT_ID_KEY, id);
    }
    return id;
  }, `p-${randomId(16)}`);
}

export function getSessionName(): string | null {
  return safe(() => sessionStorage.getItem(SESSION_NAME_KEY), null);
}

export function setDisplayName(name: string) {
  safe(() => sessionStorage.setItem(SESSION_NAME_KEY, name), undefined);
  safe(() => localStorage.setItem(LAST_NAME_KEY, name), undefined);
}

export function getLastName(): string {
  return safe(() => localStorage.getItem(LAST_NAME_KEY) ?? "", "");
}
