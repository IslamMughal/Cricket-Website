import type { AuthTokenResponse } from "@/types/auth";

function resolveApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (!configured) {
    return "/api/v1";
  }
  return configured.endsWith("/api/v1") ? configured : `${configured}/api/v1`;
}

export const API_BASE_URL = resolveApiBaseUrl();

/**
 * In-memory only access token store.
 * Never persist access tokens in localStorage, sessionStorage, or readable cookies.
 * The refresh token stays exclusively inside the backend's HttpOnly cookie.
 */
let inMemoryAccessToken: string | null = null;
let refreshInFlight: Promise<AuthTokenResponse | null> | null = null;
let authFailureHandler: (() => void) | null = null;

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function clearAccessToken(): void {
  inMemoryAccessToken = null;
}

export function setAuthFailureHandler(handler: (() => void) | null): void {
  authFailureHandler = handler;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiRequestOptions extends RequestInit {
  /** Internal flag to prevent infinite 401 refresh loops. */
  _retried?: boolean;
  /** Skip automatic refresh attempt on 401 responses. */
  skipAuthRefresh?: boolean;
}

const AUTH_NO_REFRESH_PATHS = new Set([
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
]);

function normalizePath(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}

async function parseErrorMessage(response: Response): Promise<string> {
  const text = await response.text().catch(() => "");
  if (!text) {
    return response.statusText || "Request failed";
  }
  try {
    const parsed = JSON.parse(text) as { message?: string | string[] };
    if (Array.isArray(parsed.message)) {
      return parsed.message.join(". ");
    }
    if (typeof parsed.message === "string" && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // Non-JSON error body
  }
  return text;
}

/**
 * Calls POST /api/v1/auth/refresh using the HttpOnly refresh cookie.
 * Deduplicates concurrent refresh calls so only one rotation occurs at a time.
 */
export async function refreshSession(): Promise<AuthTokenResponse | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        clearAccessToken();
        return null;
      }

      const data = (await response.json()) as AuthTokenResponse;
      setAccessToken(data.accessToken);
      return data;
    } catch {
      clearAccessToken();
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

/**
 * Typed fetch wrapper for the NestJS API (/api/v1/*).
 * - Always sends credentials: "include" so the HttpOnly refresh cookie works.
 * - Attaches the in-memory Bearer access token when available.
 * - On 401, attempts a single cookie-based token refresh and retries once.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const normalizedPath = normalizePath(path);
  const { _retried = false, skipAuthRefresh = false, headers, body, ...rest } =
    options;

  const requestHeaders = new Headers(headers);
  if (body !== undefined && !(body instanceof FormData) && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (inMemoryAccessToken && !requestHeaders.has("Authorization")) {
    requestHeaders.set("Authorization", `Bearer ${inMemoryAccessToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...rest,
    body,
    headers: requestHeaders,
    credentials: "include",
  });

  if (
    response.status === 401 &&
    !_retried &&
    !skipAuthRefresh &&
    !AUTH_NO_REFRESH_PATHS.has(normalizedPath)
  ) {
    const refreshed = await refreshSession();
    if (refreshed?.accessToken) {
      const retryHeaders = new Headers(headers);
      if (body !== undefined && !(body instanceof FormData) && !retryHeaders.has("Content-Type")) {
        retryHeaders.set("Content-Type", "application/json");
      }
      retryHeaders.set("Authorization", `Bearer ${refreshed.accessToken}`);
      return apiRequest<T>(normalizedPath, {
        ...rest,
        body,
        headers: retryHeaders,
        _retried: true,
        skipAuthRefresh: true,
      });
    }

    authFailureHandler?.();
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}
