const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

let accessToken: string | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

/** Called when a silent refresh fails, i.e. the user really is signed out. */
export function onSessionExpired(handler: (() => void) | null) {
  sessionExpiredHandler = handler;
}

interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export class ApiRequestError extends Error {
  constructor(
    public status: number,
    public code: string,
    public details?: unknown,
  ) {
    super(code);
  }
}

let refreshInFlight: Promise<string> | null = null;

/**
 * Refresh tokens are single-use: the server rotates the cookie on every call
 * and wipes all of the user's sessions if an already-used token is replayed.
 * Two tabs refreshing at the same moment would send the same cookie, so the
 * second one would log the user out everywhere. Holding a cross-tab lock makes
 * each refresh wait for the previous one, so it always sends the rotated cookie.
 */
const REFRESH_LOCK = "kosh-token-refresh";

function withRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    // The lock callback's return type is typed as T, and fn already returns a
    // promise, so the cast only undoes that extra layer for the type checker.
    return navigator.locks.request(REFRESH_LOCK, () => fn()) as Promise<T>;
  }
  return fn();
}

async function rotateRefreshToken(): Promise<string> {
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });
  const json = await res.json().catch(() => null);
  const token = json?.data?.accessToken as string | undefined;
  if (!res.ok || !token) {
    throw new ApiRequestError(
      res.status,
      json?.error?.message ?? "Session expired",
    );
  }
  accessToken = token;
  return token;
}

/**
 * Trade the refresh cookie for a fresh access token. Concurrent callers in the
 * same tab share one request. React StrictMode runs the initial refresh effect
 * twice in dev, and several requests can hit an expired token at once.
 */
export function refreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = withRefreshLock(rotateRefreshToken).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

/**
 * fetch with the bearer token attached. If the access token has expired (401
 * while signed in) it refreshes silently once and retries, instead of
 * surfacing a failure that screens would show as "no data".
 */
async function authedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const send = () =>
    fetch(`${API_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init.headers as Record<string, string> | undefined),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });

  const res = await send();
  if (res.status !== 401 || !accessToken || path.startsWith("/auth/refresh")) {
    return res;
  }

  try {
    await refreshAccessToken();
  } catch {
    accessToken = null;
    sessionExpiredHandler?.();
    return res;
  }
  return send();
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await authedFetch(path, options);
  // 204 No Content (e.g. DELETE) has no body, so there is nothing to parse.
  if (res.status === 204) return undefined as T;
  const json = await res.json();

  if (!res.ok) {
    const err = json.error as ApiError;
    throw new ApiRequestError(res.status, err?.message ?? "Request failed", err?.details);
  }

  return json.data as T;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

async function requestPaginated<T>(path: string): Promise<Paginated<T>> {
  const res = await authedFetch(path);
  const json = await res.json();

  if (!res.ok) {
    const err = json.error as ApiError;
    throw new ApiRequestError(res.status, err?.message ?? "Request failed", err?.details);
  }

  return { data: json.data, meta: json.meta };
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  getPaginated: <T>(path: string) => requestPaginated<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "DELETE",
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
};
