import type { Role, Session } from "./types";

export const SESSION_KEY = "cyberrisk.session";
export const TOKEN_KEY = "cyberrisk.token";
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session, token?: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  if (token) localStorage.setItem(TOKEN_KEY, token);
}

export function signOut(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

export function hasRole(role: Role): boolean {
  return getSession()?.role === role;
}

async function post(path: string, body: unknown) {
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running on " + API_URL + "?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = (data as { detail?: unknown }).detail;
    throw new Error(
      typeof d === "string" ? d : Array.isArray(d) ? d.map((x: { msg?: string }) => x.msg).join(", ") : "Request failed"
    );
  }
  return data;
}

export async function login(username: string, password: string): Promise<Session> {
  const data = (await post("/auth/login", { username, password })) as {
    token: string;
    user: { id: string; username: string; role: Role; name: string };
  };
  const session: Session = {
    userId: data.user.id,
    username: data.user.username,
    role: data.user.role,
    name: data.user.name,
  };
  saveSession(session, data.token);
  return session;
}

export async function signup(name: string, email: string, password: string): Promise<Session> {
  await post("/auth/signup", { name, email, password });
  return login(email, password); // sign-up always creates an Analyst
}
