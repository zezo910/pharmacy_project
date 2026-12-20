import { API_BASE } from './search';

export interface CategorySummary {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  drugCount: number;
  availableDrugCount: number;
}

export async function fetchCategories(): Promise<CategorySummary[]> {
  const res = await fetch(`${API_BASE}/categories`);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new Error(message ?? `Failed to load categories (${res.status})`);
  }
  return res.json();
}