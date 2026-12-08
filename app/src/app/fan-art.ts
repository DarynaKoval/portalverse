const API_URL = "http://localhost:3000";

export interface FanArt {
  id: number;
  name: string;
  user: {
    id: number;
    name: string;
  };
}

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const result = await response.json();

    if (Array.isArray(result.message)) return result.message.join(", ");
    if (typeof result.message === "string") return result.message;
  } catch (e) {
    console.error(e);
  }

  return `Request failed (${response.status})`;
}

export async function getFanArts(): Promise<FanArt[]> {
  const response = await fetch(`${API_URL}/fanarts`);

  if (!response.ok) throw new Error(await getErrorMessage(response));

  const fanArts = (await response.json()) as FanArt[];

  return fanArts.sort((a, b) => b.id - a.id);
}

export async function createFanArt(name: string, art: File): Promise<FanArt> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Please log in to upload fan art.");

  const formData = new FormData();
  formData.append("name", name);
  formData.append("art", art);

  const response = await fetch(`${API_URL}/fanarts`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${token}`,
    },
    body: formData,
  });

  if (!response.ok) throw new Error(await getErrorMessage(response));

  return response.json() as Promise<FanArt>;
}

export function getFanArtImageUrl(id: number): string {
  return `${API_URL}/fanarts/${id}/image`;
}
