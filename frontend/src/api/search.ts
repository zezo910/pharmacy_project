import type { SearchResult } from './types';

export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export async function searchDrugs(
  drug: string,
  location?: { lat: number; lng: number },
): Promise<SearchResult> {
  const params = new URLSearchParams({ drug });
  if (location) {
    params.set('lat', String(location.lat));
    params.set('lng', String(location.lng));
  }
  const res = await fetch(`${API_BASE}/search?${params.toString()}`);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? `Search failed (${res.status})`);
  }
  return res.json();
}