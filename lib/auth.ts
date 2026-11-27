import type { Role, Session } from "./types";
import { store, SESSION_KEY } from "./mock";

export { SESSION_KEY };

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  if (typeof window !== "undefined") localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function login(username: string, password: string): Promise<Session> {
  await new Promise(r => setTimeout(r, 300));
  const all = [...store.users, ...store.registeredUsers];
  const user = all.find(u => u.username === username && u.password === password && u.active);
  if (!user) throw new Error("Invalid username or password.");
  const session: Session = { userId: user.id, username: user.username, role: user.role, name: user.name };
  saveSession(session);
  return session;
}

export async function signup(name: string, email: string, password: string): Promise<Session> {
  await new Promise(r => setTimeout(r, 300));
  const all = [...store.users, ...store.registeredUsers];
  if (all.find(u => u.email === email || u.username === email)) {
    throw new Error("An account with this email already exists.");
  }
  const newUser = {
    id: `user-${Date.now()}`,
    username: email,
    password,
    name,
    email,
    role: "analyst" as Role,
    active: true,
    createdAt: new Date().toISOString(),
  };
  store.registeredUsers.push(newUser);
  const session: Session = { userId: newUser.id, username: newUser.username, role: "analyst", name };
  saveSession(session);
  return session;
}

export function signOut(): void {
  if (typeof window !== "undefined") localStorage.removeItem(SESSION_KEY);
}

export function hasRole(role: Role): boolean {
  return getSession()?.role === role;
}
