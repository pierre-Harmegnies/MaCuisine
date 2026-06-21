import type { Recipe } from "../types/recipe";

const API = "/api/suggest";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail || `Erreur ${res.status}`);
  }
  return res.json();
}

export async function suggestLocal(ingredients: string[]): Promise<Recipe[]> {
  return request<Recipe[]>(`${API}/local`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients }),
  });
}

export async function suggestAI(ingredients: string[], count: number = 5): Promise<Recipe[]> {
  return request<Recipe[]>(`${API}/ai`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients, use_ai: true, count }),
  });
}
