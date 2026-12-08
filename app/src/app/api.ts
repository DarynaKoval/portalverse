import { API_URL, getToken } from "./session";

// Small helper for requests to our own NestJS API.
// auth = true adds the "Authorization: Basic ..." header of the logged-in user.
export async function apiRequest<T = unknown>(
  path: string,
  init: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (auth && token) headers.set("Authorization", `Basic ${token}`);
  if (init.body && typeof init.body === "string")
    headers.set("Content-Type", "application/json");

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = Array.isArray(result.message)
      ? result.message.join(", ")
      : result.message;
    throw new Error(message || `Request failed (${response.status})`);
  }
  return result as T;
}

export function userAvatarUrl(id: number, hasAvatar: boolean): string | null {
  return hasAvatar ? `${API_URL}/users/${id}/avatar` : null;
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
