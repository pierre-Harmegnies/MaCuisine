export interface ShoppingItem {
  name: string;
  quantity: number | null;
  unit: string | null;
  checked: boolean;
  from_recipe: string | null;
}

export interface ShoppingList {
  _id: string;
  name: string;
  items: ShoppingItem[];
  created_at: string;
  updated_at: string;
}
