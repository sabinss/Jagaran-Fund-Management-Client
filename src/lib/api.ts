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
 * Trade the refresh cookie for a fresh access token.
 *
 * Refresh tokens are single-use (the server wipes the user's sessions if one is
 * replayed), so concurrent callers must share one request. React StrictMode
 * runs the initial refresh effect twice in dev, and several requests can hit
 * an expired token at once.
 */
export function refreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then(async (res) => {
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
      })
      .finally(() => {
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
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
