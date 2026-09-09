export const CATEGORIES = [
  "Entrée froide",
  "Entrée chaude",
  "Plat",
  "Accompagnement",
  "Salade",
  "Dessert",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Ingredient {
  name: string;
  quantity: number | null;
  unit: string | null;
}

export interface Step {
  order: number;
  description: string;
}

export interface RecipeSource {
  type: "manual" | "url" | "upload";
  url: string | null;
  original_filename: string | null;
}

export interface Recipe {
  _id: string;
  title: string;
  slug: string;
  category: Category | null;
  portions: number | null;
  prep_time_minutes: number | null;
  cook_time_minutes: number | null;
  total_time_minutes: number | null;
  calories_per_serving: number | null;
  calories_details: {
    total_kcal: number | null;
    portions: number;
    details: { ingredient: string; matched?: string; kcal: number | null }[];
    not_found: string[];
    source: string;
  } | null;
  ingredients: Ingredient[];
  steps: Step[];
  tags: string[];
  notes: string | null;
  source: RecipeSource;
  image_url: string | null;
  images: string[];
  created_at: string;
  updated_at: string;
}

export interface RecipeFormData {
  title: string;
  category: Category | null;
  portions: number | null;
  prep_time_minutes: number | null;
  cook_time_minutes: number | null;
  calories_per_serving: number | null;
  ingredients: Ingredient[];
  steps: Step[];
  tags: string[];
  notes: string;
}

export interface RecipeListResponse {
  recipes: Recipe[];
  total: number;
}

export interface ExtractedRecipe {
  title: string;
  category: Category | null;
  portions: number | null;
  prep_time_minutes: number | null;
  cook_time_minutes: number | null;
  total_time_minutes: number | null;
  calories_per_serving: number | null;
  ingredients: Ingredient[];
  steps: Step[];
  tags: string[];
  notes: string | null;
  image_url: string | null;
  source: RecipeSource;
}
