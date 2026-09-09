export const DAYS = [
  "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche",
] as const;

export const MEALS = ["Déjeuner", "Dîner", "Souper"] as const;

export type Day = (typeof DAYS)[number];
export type Meal = (typeof MEALS)[number];

export interface MenuItem {
  recipe_slug: string | null;
  recipe_title: string | null;
  custom_text: string | null;
}

export interface MenuSlot {
  items: MenuItem[];
}

export interface WeeklyMenu {
  _id: string;
  name: string;
  week_start: string | null;
  slots: Record<string, Record<string, MenuSlot>>;
  collations: Record<string, string>;
  notes: Record<string, string>;
  created_at: string;
  updated_at: string;
}
