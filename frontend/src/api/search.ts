import type { SearchResult } from './types';

export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export async function searchDrugs(
  drug: string,
  location?: { lat: number; lng: number },
  categorySlug?: string | null,
): Promise<SearchResult> {
  const params = new URLSearchParams();
  if (drug.trim()) params.set('drug', drug.trim());
  if (categorySlug) params.set('category', categorySlug);
  if (location) {
    params.set('lat', String(location.lat));
    params.set('lng', String(location.lng));
  }

  const res = await fetch(`${API_BASE}/search?${params.toString()}`);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new Error(message ?? `Search failed (${res.status})`);
  }
  return res.json();
}