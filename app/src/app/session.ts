import { useEffect, useState } from "react";

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export interface SessionUser {
  id: number;
  name: string;
  isAdmin: boolean;
  hasAvatar?: boolean;
  avatarVersion?: number;
}

const CHANGE_EVENT = "portalverse-session";

export function getToken(): string | null {
  return localStorage.getItem("token");
}

export function getSessionUser(): SessionUser | null {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function setNameCookie(name: string) {
  document.cookie = `portalverse_name=${encodeURIComponent(name)}; Path=/; SameSite=Lax; Max-Age=2592000`;
}

export function saveSession(token: string, user: SessionUser) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify({ ...user, avatarVersion: Date.now() }));
  setNameCookie(user.name);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function updateSessionUser(changes: Partial<SessionUser>) {
  const current = getSessionUser();
  if (!current) return;
  const next = { ...current, ...changes };
  localStorage.setItem("user", JSON.stringify(next));
  setNameCookie(next.name);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  document.cookie = "portalverse_name=; Path=/; Max-Age=0";
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useSession(): SessionUser | null {
  const [user, setUser] = useState<SessionUser | null>(() => getSessionUser());

  useEffect(() => {
    const update = () => setUser(getSessionUser());
    window.addEventListener(CHANGE_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(CHANGE_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  return user;
}

export function getAvatarUrl(user: SessionUser): string | null {
  if (!user.hasAvatar) return null;
  return `${API_URL}/users/${user.id}/avatar?v=${user.avatarVersion ?? 0}`;
}
