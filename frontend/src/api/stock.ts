import type { StockLocation, StockItem } from "../types/stock";

const API = "/api/stock";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail || `Erreur ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function fetchLocations(): Promise<StockLocation[]> {
  return request<StockLocation[]>(API);
}

export async function createLocation(name: string): Promise<StockLocation> {
  return request<StockLocation>(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

export async function updateLocation(
  id: string,
  data: { name?: string; items?: StockItem[] }
): Promise<StockLocation> {
  return request<StockLocation>(`${API}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteLocation(id: string): Promise<void> {
  return request<void>(`${API}/${id}`, { method: "DELETE" });
}

export interface StockMatch {
  search_name: string;
  stock_name: string;
  quantity: number | null;
  unit: string | null;
  location_name: string;
  sub_location: string | null;
}

export async function checkStock(names: string[]): Promise<StockMatch[]> {
  const params = new URLSearchParams();
  names.forEach((n) => params.append("names", n));
  return request<StockMatch[]>(`${API}/search?${params}`);
}
