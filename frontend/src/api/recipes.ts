import type {
  ExtractedRecipe,
  Recipe,
  RecipeFormData,
  RecipeListResponse,
} from "../types/recipe";

const API = "/api";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail || `Erreur ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function fetchRecipes(params?: {
  q?: string;
  tags?: string[];
  category?: string;
  letter?: string;
  skip?: number;
  limit?: number;
}): Promise<RecipeListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.q) searchParams.set("q", params.q);
  if (params?.category) searchParams.set("category", params.category);
  if (params?.letter) searchParams.set("letter", params.letter);
  if (params?.tags) {
    params.tags.forEach((t) => searchParams.append("tags", t));
  }
  if (params?.skip) searchParams.set("skip", String(params.skip));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  const qs = searchParams.toString();
  return request<RecipeListResponse>(`${API}/recipes${qs ? `?${qs}` : ""}`);
}

export async function fetchRecipe(slug: string): Promise<Recipe> {
  return request<Recipe>(`${API}/recipes/${slug}`);
}

export async function createRecipe(data: RecipeFormData): Promise<Recipe> {
  return request<Recipe>(`${API}/recipes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateRecipe(
  slug: string,
  data: Partial<RecipeFormData>
): Promise<Recipe> {
  return request<Recipe>(`${API}/recipes/${slug}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteRecipe(slug: string): Promise<void> {
  return request<void>(`${API}/recipes/${slug}`, { method: "DELETE" });
}

export interface TagCount { tag: string; count: number; }

export async function fetchTags(): Promise<TagCount[]> {
  return request<TagCount[]>(`${API}/recipes/tags`);
}

export async function importJsonRecipe(
  file: File
): Promise<ExtractedRecipe> {
  const form = new FormData();
  form.append("file", file);
  return request<ExtractedRecipe>(`${API}/extract/import-json`, {
    method: "POST",
    body: form,
  });
}

export async function extractFromFile(
  file: File
): Promise<ExtractedRecipe> {
  const form = new FormData();
  form.append("file", file);
  return request<ExtractedRecipe>(`${API}/extract/upload`, {
    method: "POST",
    body: form,
  });
}

export async function checkUrl(
  url: string
): Promise<{ has_structured_data: boolean; needs_ai: boolean }> {
  return request(`${API}/extract/url/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
}

export async function extractFromUrl(
  url: string,
  useAi: boolean = true
): Promise<ExtractedRecipe> {
  return request<ExtractedRecipe>(`${API}/extract/url`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, use_ai: useAi }),
  });
}

export async function uploadImage(
  slug: string,
  file: File
): Promise<{ url: string }> {
  const form = new FormData();
  form.append("file", file);
  return request<{ url: string }>(`${API}/recipes/${slug}/images`, {
    method: "POST",
    body: form,
  });
}

export async function deleteImage(
  slug: string,
  imageUrl: string
): Promise<void> {
  const params = new URLSearchParams({ url: imageUrl });
  return request<void>(`${API}/recipes/${slug}/images?${params}`, {
    method: "DELETE",
  });
}

export function getExportUrl(): string {
  return `${API}/export`;
}

export async function importData(
  file: File,
  mode: "merge" | "overwrite" = "merge"
): Promise<{ status: string; stats: Record<string, { inserted: number; updated: number; skipped: number }> }> {
  const form = new FormData();
  form.append("file", file);
  return request(`${API}/import?mode=${mode}`, {
    method: "POST",
    body: form,
  });
}
