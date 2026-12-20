// Administrator authentication store supporting:
// 1. Firebase Auth (Google Sign-In) with verified admin email/RBAC for live Firestore sync across all hosts
// 2. Optional server-side Bearer token held strictly in memory (never in localStorage/sessionStorage)

import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import { clearAdminCheckCache, verifyFirebaseUserIsAdmin } from "./firestoreSync";

export interface AdminUser {
  email: string;
  authMethod?: "firebase" | "server";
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
let firebaseAdminUser: AdminUser | null = null;
let firebaseAuthInitialized = false;

const authListeners = new Set<(authenticated: boolean, user: AdminUser | null) => void>();

function notifyAuthListeners(): void {
  const authed = isAdminAuthenticated();
  const user = authed ? getAdminUser() : null;
  authListeners.forEach((cb) => cb(authed, user));
}

// Keep Firebase admin auth state synchronized across refreshes & tabs
if (typeof window !== "undefined") {
  onAuthStateChanged(auth, async (fbUser) => {
    try {
      if (fbUser && fbUser.emailVerified) {
        const isAdmin = await verifyFirebaseUserIsAdmin(fbUser);
        if (isAdmin) {
          firebaseAdminUser = { email: fbUser.email || "admin", authMethod: "firebase" };
        } else {
          firebaseAdminUser = null;
        }
      } else {
        firebaseAdminUser = null;
      }
    } catch {
      firebaseAdminUser = null;
    } finally {
      firebaseAuthInitialized = true;
      notifyAuthListeners();
    }
  });
}

export function isFirebaseAuthReady(): boolean {
  return firebaseAuthInitialized;
}

export function isFirebaseAdminAuthenticated(): boolean {
  return Boolean(firebaseAdminUser && auth.currentUser?.emailVerified);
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
  if (isFirebaseAdminAuthenticated()) return true;
  if (!inMemoryToken) return false;
  if (inMemoryExpiresAt > 0 && Date.now() >= inMemoryExpiresAt) {
    clearAdminSession();
    return false;
  }
  return true;
}

export function getAdminToken(): string | null {
  if (!inMemoryToken) return null;
  if (inMemoryExpiresAt > 0 && Date.now() >= inMemoryExpiresAt) {
    clearAdminSession();
    return null;
  }
  return inMemoryToken;
}

export function getAdminUser(): AdminUser | null {
  if (isFirebaseAdminAuthenticated()) return firebaseAdminUser;
  if (inMemoryToken && (inMemoryExpiresAt === 0 || Date.now() < inMemoryExpiresAt)) {
    return inMemoryUser;
  }
  return null;
}

export function setAdminSession(token: string, email: string, expiresAt: number): void {
  inMemoryToken = token;
  inMemoryUser = { email, authMethod: "server" };
  inMemoryExpiresAt = expiresAt;
  notifyAuthListeners();
}

export function clearAdminSession(): void {
  inMemoryToken = null;
  inMemoryUser = null;
  inMemoryExpiresAt = 0;
  notifyAuthListeners();
}

export async function loginWithGoogleAdmin(): Promise<{ success: boolean; message?: string }> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const fbUser = result.user;
    if (!fbUser || !fbUser.emailVerified) {
      await signOut(auth);
      clearAdminCheckCache();
      return {
        success: false,
        message: "A verified Google account is required for administrator access.",
      };
    }

    const isAdmin = await verifyFirebaseUserIsAdmin(fbUser);
    if (!isAdmin) {
      await signOut(auth);
      clearAdminCheckCache();
      firebaseAdminUser = null;
      notifyAuthListeners();
      return {
        success: false,
        message: `Access denied: ${fbUser.email || "This account"} is not authorized as an administrator.`,
      };
    }

    firebaseAdminUser = { email: fbUser.email || "admin", authMethod: "firebase" };
    notifyAuthListeners();
    return { success: true };
  } catch (err: any) {
    const code = err?.code || "";
    if (code === "auth/popup-closed-by-user") {
      return { success: false, message: "Sign-in cancelled. Please try again." };
    }
    if (code === "auth/popup-blocked") {
      return { success: false, message: "Browser blocked the sign-in popup. Please allow popups and retry." };
    }
    if (code === "auth/unauthorized-domain") {
      return {
        success: false,
        message:
          "This domain is not yet authorized in Firebase Authentication. Add this domain under Firebase Console -> Authentication -> Settings -> Authorized domains.",
      };
    }
    return { success: false, message: err?.message || "Google sign-in failed. Please try again." };
  }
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
      message: `Auth server unavailable on this host (HTTP ${res.status}). Use "Sign in with Google" above for live admin access on any host.`,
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
      message: `Server login unavailable on this host (HTTP ${res.status}). Please use "Sign in with Google" above to update live prices & news.`,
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
  }
  try {
    if (auth.currentUser) {
      await signOut(auth);
    }
  } catch {
    // ignore firebase signout errors
  } finally {
    clearAdminCheckCache();
    firebaseAdminUser = null;
    clearAdminSession();
  }
}
