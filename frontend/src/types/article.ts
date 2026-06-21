export const ARTICLE_CATEGORIES = [
  "Inventaire frigo",
  "Inventaire congélateur",
  "Électroménager",
  "Astuces",
  "Général",
] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

export interface Article {
  _id: string;
  title: string;
  slug: string;
  category: string;
  content: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ArticleListResponse {
  articles: Article[];
  total: number;
}
