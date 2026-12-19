// Strict in-memory Administrator authentication store.
// Tokens are never persisted to localStorage or sessionStorage to prevent XSS token theft.

export interface AdminUser {
  email: string;
}

export interface AuthStatusResponse {
  initialized: boolean;
  envConfigured: boolean;
  authenticated: boolean;
  user: AdminUser | null;
}

let inMemoryToken: string | null = null;
let inMemoryExpiresAt: number = 0;
let inMemoryUser: AdminUser | null = null;
const authListeners = new Set<(authenticated: boolean, user: AdminUser | null) => void>();

function notifyAuthListeners(): void {
  const authed = isAdminAuthenticated();
  const user = authed ? inMemoryUser : null;
  authListeners.forEach((cb) => cb(authed, user));
}

export function subscribeAdminAuth(
  cb: (authenticated: boolean, user: AdminUser | null) => void
): () => void {
  authListeners.add(cb);
  return () => {
    authListeners.delete(cb);
  };
}

export function isAdminAuthenticated(): boolean {
  if (!inMemoryToken) return false;
  if (inMemoryExpiresAt > 0 && Date.now() >= inMemoryExpiresAt) {
    clearAdminSession();
    return false;
  }
  return true;
}

export function getAdminToken(): string | null {
  return isAdminAuthenticated() ? inMemoryToken : null;
}

export function getAdminUser(): AdminUser | null {
  return isAdminAuthenticated() ? inMemoryUser : null;
}

export function setAdminSession(token: string, email: string, expiresAt: number): void {
  inMemoryToken = token;
  inMemoryUser = { email };
  inMemoryExpiresAt = expiresAt;
  notifyAuthListeners();
}

export function clearAdminSession(): void {
  inMemoryToken = null;
  inMemoryUser = null;
  inMemoryExpiresAt = 0;
  notifyAuthListeners();
}

export function getAdminAuthHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  const token = getAdminToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

export async function adminFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = getAdminAuthHeaders(init.headers);
  const res = await fetch(input, { ...init, headers });
  if (res.status === 401 && inMemoryToken) {
    clearAdminSession();
  }
  return res;
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  const res = await fetch("/api/auth/status", {
    headers: getAdminAuthHeaders(),
  });
  const contentType = res.headers.get("content-type") || "";
  if (!res.ok || !contentType.includes("application/json")) {
    throw new Error("Unable to verify authentication status");
  }
  return res.json();
}

export async function setupFirstAdmin(
  email: string,
  password: string
): Promise<{ success: boolean; message?: string }> {
  const res = await fetch("/api/auth/setup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return {
      success: false,
      message: `Auth server unavailable on this host (HTTP ${res.status}). On Netlify, deploy via GitHub (not drag-and-drop) so /api/auth/* functions run, or use a Node server (npm start).`,
    };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.token) {
    return { success: false, message: data?.message || "Failed to initialize admin account." };
  }
  setAdminSession(data.token, data.email || email, Number(data.expiresAt) || Date.now() + 12 * 3600 * 1000);
  return { success: true };
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ success: boolean; message?: string }> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return {
      success: false,
      message: `Auth backend unavailable (HTTP ${res.status}). Static drag-and-drop deploys do not run /api/auth/login—deploy via GitHub to Netlify with ADMIN_EMAIL and ADMIN_PASSWORD set.`,
    };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.token) {
    return { success: false, message: data?.message || `Login failed (HTTP ${res.status}).` };
  }
  setAdminSession(data.token, data.email || email, Number(data.expiresAt) || Date.now() + 12 * 3600 * 1000);
  return { success: true };
}

export async function logoutAdmin(): Promise<void> {
  try {
    if (getAdminToken()) {
      await adminFetch("/api/auth/logout", { method: "POST" });
    }
  } catch {
    // ignore network error on logout
  } finally {
    clearAdminSession();
  }
}
