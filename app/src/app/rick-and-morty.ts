const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export interface ApiPage<T> {
  info: {
    count: number;
    pages: number;
    next: string | null;
    prev: string | null;
  };
  results: T[];
}

export interface Character {
  id: number;
  name: string;
  status: "Alive" | "Dead" | "unknown";
  species: string;
  type: string;
  gender: string;
  origin: { name: string; url: string };
  location: { name: string; url: string };
  image: string;
  episode: string[];
  url: string;
  created: string;
}

export interface Episode {
  id: number;
  name: string;
  air_date: string;
  episode: string;
  characters: string[];
  url: string;
  created: string;
}

export interface Location {
  id: number;
  name: string;
  type: string;
  dimension: string;
  residents: string[];
  url: string;
  created: string;
}

export type Resource = "character" | "episode" | "location";

export async function getPage<T>(
  resource: Resource,
  page = 1,
  filters: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<ApiPage<T>> {
  const params = new URLSearchParams({ page: String(page), ...filters });
  const response = await fetch(
    `${API_URL}/rick-and-morty/${resource}?${params}`,
    { signal },
  );

  if (response.status === 404) {
    return {
      info: { count: 0, pages: 0, next: null, prev: null },
      results: [],
    };
  }

  if (!response.ok)
    throw new Error(`Rick and Morty API error: ${response.status}`);

  return response.json() as Promise<ApiPage<T>>;
}

export async function getOne<T>(
  resource: Resource,
  id: number,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`${API_URL}/rick-and-morty/${resource}/${id}`, {
    signal,
  });

  if (!response.ok)
    throw new Error(`Rick and Morty API error: ${response.status}`);

  return response.json() as Promise<T>;
}

// Several records in one request (used for location residents and episode cast).
export async function getMany<T>(
  resource: Resource,
  ids: number[],
  signal?: AbortSignal,
): Promise<T[]> {
  if (!ids.length) return [];
  const response = await fetch(
    `${API_URL}/rick-and-morty/${resource}/by-ids/${ids.slice(0, 50).join(",")}`,
    { signal },
  );
  if (!response.ok)
    throw new Error(`Rick and Morty API error: ${response.status}`);
  return response.json() as Promise<T[]>;
}

// "https://rickandmortyapi.com/api/location/3" -> 3 (null for "unknown" with empty url)
export function idFromUrl(url: string): number | null {
  const match = /\/(\d+)$/.exec(url || "");
  return match ? Number(match[1]) : null;
}

// Character pictures have a fixed address, so they need no extra request.
export function characterImage(id: number): string {
  return `https://rickandmortyapi.com/api/character/avatar/${id}.jpeg`;
}
