import type { ShoppingList } from "../types/shopping";

const API = "/api/shopping";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail || `Erreur ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function fetchShoppingLists(): Promise<ShoppingList[]> {
  return request<ShoppingList[]>(API);
}

export async function createShoppingList(name: string): Promise<ShoppingList> {
  return request<ShoppingList>(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

export async function fetchShoppingList(id: string): Promise<ShoppingList> {
  return request<ShoppingList>(`${API}/${id}`);
}

export async function updateShoppingList(
  id: string,
  data: { name?: string; items?: ShoppingList["items"] }
): Promise<ShoppingList> {
  return request<ShoppingList>(`${API}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteShoppingList(id: string): Promise<void> {
  return request<void>(`${API}/${id}`, { method: "DELETE" });
}

export async function addRecipesToList(
  id: string,
  recipeSlugs: string[]
): Promise<ShoppingList> {
  return request<ShoppingList>(`${API}/${id}/add-recipes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recipe_slugs: recipeSlugs }),
  });
}
