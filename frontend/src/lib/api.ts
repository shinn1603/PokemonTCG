import { ApiResponse } from "./types";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pv_access_token");
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pv_refresh_token");
}

export function setAuthTokens(accessToken: string, refreshToken: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("pv_access_token", accessToken);
  localStorage.setItem("pv_refresh_token", refreshToken);
}

export function clearAuthTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("pv_access_token");
  localStorage.removeItem("pv_refresh_token");
}

let refreshInFlight: Promise<boolean> | null = null;

async function tryRefreshAccessToken(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store"
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data?.accessToken && json.data?.refreshToken) {
        setAuthTokens(json.data.accessToken, json.data.refreshToken);
        return true;
      }
      clearAuthTokens();
      return false;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}, _retried = false): Promise<ApiResponse<T>> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined)
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      cache: "no-store"
    });
  } catch {
    throw new Error(`Không kết nối được server (${API_BASE}). Vui lòng kiểm tra Backend đã bật chưa.`);
  }

  if (
    res.status === 401 &&
    !_retried &&
    !path.startsWith("/api/v1/auth/login") &&
    !path.startsWith("/api/v1/auth/refresh") &&
    getRefreshToken()
  ) {
    const refreshed = await tryRefreshAccessToken();
    if (refreshed) {
      return apiFetch<T>(path, options, true);
    }
  }

  const payload = await res.json().catch(() => ({
    success: false,
    message: `Máy chủ phản hồi lỗi (${res.status})`,
    data: null,
    timestamp: new Date().toISOString()
  }));

  if (!res.ok || payload.success === false) {
    const errMsg = payload.errors
      ? Object.values(payload.errors).join("; ")
      : payload.message || `Thao tác không thành công (${res.status})`;
    throw new Error(errMsg);
  }
  return payload as ApiResponse<T>;
}
