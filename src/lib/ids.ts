const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** getRandomValues works in insecure contexts (LAN demos over http), unlike crypto.randomUUID. */
export function randomId(length = 14): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}
