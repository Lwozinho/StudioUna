import type { ApiErrorPayload, AuthUser } from "../types/domain";

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") ?? "http://localhost:3333";

export const IS_DEMO_MODE =
  import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE === "true";

export const AUTH_EXPIRED_EVENT = "studio-una:auth-expired";

const ACCESS_TOKEN_KEY = "studio_una_access_token";
const REFRESH_TOKEN_KEY = "studio_una_refresh_token";
const USER_KEY = "studio_una_user";

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface StoredSession {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export function getStoredSession(): StoredSession | null {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  const userRaw = localStorage.getItem(USER_KEY);

  if (!accessToken || !refreshToken || !userRaw) {
    return null;
  }

  try {
    const user = JSON.parse(userRaw) as AuthUser;
    return { user, accessToken, refreshToken };
  } catch {
    clearStoredSession();
    return null;
  }
}

export function saveStoredSession(session: StoredSession): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, session.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, session.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
}

export function clearStoredSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const session = getStoredSession();
  if (!session) {
    return null;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });

      if (!response.ok) {
        clearStoredSession();
        window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
        return null;
      }

      const data = (await response.json()) as StoredSession;
      saveStoredSession(data);
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  skipAuth?: boolean;
  keepalive?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, skipAuth = false, keepalive = false } = options;

  if (IS_DEMO_MODE) {
    const { handleDemoApiRequest } = await import("./demo-api");
    return handleDemoApiRequest<T>(path, method, body);
  }

  const executeFetch = async (token?: string): Promise<Response> => {
    const headers: Record<string, string> = {};
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (!skipAuth && token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      keepalive,
    });
  };

  const session = getStoredSession();
  let response = await executeFetch(session?.accessToken);

  if (response.status === 401 && !skipAuth) {
    if (session?.refreshToken) {
      const nextToken = await refreshAccessToken();
      if (nextToken) {
        response = await executeFetch(nextToken);
      }
    }
    if (response.status === 401) {
      clearStoredSession();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json");

  if (!response.ok) {
    if (isJson) {
      const payload = (await response.json()) as Partial<ApiErrorPayload>;
      throw new ApiRequestError(
        payload.error?.message ?? "Erro ao processar requisição.",
        response.status,
        payload.error?.code ?? "REQUEST_ERROR",
        payload.error?.details,
      );
    }
    throw new ApiRequestError(
      "Não foi possível se comunicar com o servidor.",
      response.status,
      "NETWORK_ERROR",
    );
  }

  return (await response.json()) as T;
}

export async function downloadMonthlyCsv(month: string): Promise<void> {
  if (IS_DEMO_MODE) {
    const { downloadDemoMonthlyCsv } = await import("./demo-api");
    downloadDemoMonthlyCsv(month);
    return;
  }

  const session = getStoredSession();
  const response = await fetch(
    `${API_BASE_URL}/api/dashboard/export-csv?month=${encodeURIComponent(month)}`,
    {
      headers: session?.accessToken
        ? { Authorization: `Bearer ${session.accessToken}` }
        : undefined,
    },
  );

  if (!response.ok) {
    throw new ApiRequestError(
      "Não foi possível gerar o relatório CSV.",
      response.status,
      "CSV_EXPORT_ERROR",
    );
  }

  const blob = await response.blob();
  const downloadUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = downloadUrl;
  anchor.download = `relatorio-studio-una-${month}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(downloadUrl);
}
