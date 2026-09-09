import type { Article, ArticleListResponse } from "../types/article";

const API = "/api/articles";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail || `Erreur ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function fetchArticles(params?: {
  tag?: string;
  q?: string;
  skip?: number;
  limit?: number;
}): Promise<ArticleListResponse> {
  const sp = new URLSearchParams();
  if (params?.tag) sp.set("tag", params.tag);
  if (params?.q) sp.set("q", params.q);
  if (params?.skip) sp.set("skip", String(params.skip));
  if (params?.limit) sp.set("limit", String(params.limit));
  const qs = sp.toString();
  return request<ArticleListResponse>(`${API}${qs ? `?${qs}` : ""}`);
}

export async function fetchArticleTags(): Promise<string[]> {
  return request<string[]>(`${API}/tags`);
}

export async function fetchBacklinks(slug: string): Promise<{ _id: string; title: string; slug: string }[]> {
  return request(`${API}/backlinks/${slug}`);
}

export async function fetchArticle(slug: string): Promise<Article> {
  return request<Article>(`${API}/${slug}`);
}

export async function createArticle(data: {
  title: string;
  content: string;
  tags: string[];
}): Promise<Article> {
  return request<Article>(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateArticle(
  slug: string,
  data: { title?: string; content?: string; tags?: string[] }
): Promise<Article> {
  return request<Article>(`${API}/${slug}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteArticle(slug: string): Promise<void> {
  return request<void>(`${API}/${slug}`, { method: "DELETE" });
}
