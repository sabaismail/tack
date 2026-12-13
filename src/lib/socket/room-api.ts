export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new ApiError(body.error ?? "Something went wrong. Try again.", res.status);
  return body;
}

export const createRoom = () => request<{ code: string }>("/api/rooms", { method: "POST" });

export const checkRoom = (code: string) =>
  request<{ code: string; peers: number }>(`/api/rooms/${encodeURIComponent(code)}`);
