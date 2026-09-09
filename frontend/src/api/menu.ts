import type { WeeklyMenu, MenuSlot } from "../types/menu";
import type { ShoppingList } from "../types/shopping";

const API = "/api/menus";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail || `Erreur ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function fetchMenus(): Promise<WeeklyMenu[]> {
  return request<WeeklyMenu[]>(API);
}

export async function createMenu(name: string): Promise<WeeklyMenu> {
  return request<WeeklyMenu>(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

export async function updateMenu(
  id: string,
  data: { name?: string; slots?: Record<string, Record<string, MenuSlot>>; collations?: Record<string, string>; notes?: Record<string, string> }
): Promise<WeeklyMenu> {
  return request<WeeklyMenu>(`${API}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteMenu(id: string): Promise<void> {
  return request<void>(`${API}/${id}`, { method: "DELETE" });
}

export async function generateShoppingFromMenu(id: string): Promise<ShoppingList> {
  return request<ShoppingList>(`${API}/${id}/generate-shopping`, {
    method: "POST",
  });
}
