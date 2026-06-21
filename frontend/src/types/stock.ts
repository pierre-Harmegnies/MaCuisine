export interface StockItem {
  name: string;
  quantity: number | null;
  unit: string | null;
  date_added: string | null;
  expiry_date: string | null;
  priority: boolean;
  location: string | null;
  notes: string | null;
}

export interface StockLocation {
  _id: string;
  name: string;
  items: StockItem[];
  created_at: string;
  updated_at: string;
}
