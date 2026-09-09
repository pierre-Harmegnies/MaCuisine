const API = "/api/calories";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail || `Erreur ${res.status}`);
  }
  return res.json();
}

export interface CaloriesDetail {
  ingredient: string;
  matched?: string;
  kcal_100g?: number;
  quantity_g?: number | null;
  kcal: number | null;
}

export interface CaloriesResult {
  calories_per_serving: number | null;
  total_kcal: number | null;
  portions: number;
  details: CaloriesDetail[];
  not_found: string[];
  source: string;
}

export async function estimateCalories(
  recipeSlug: string,
  useAi: boolean = false
): Promise<CaloriesResult> {
  return request<CaloriesResult>(`${API}/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recipe_slug: recipeSlug, use_ai: useAi }),
  });
}
