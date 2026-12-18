export interface PharmacyResult {
  stockItemId: number;
  pharmacy: {
    id: number;
    name: string;
    address: string;
    phone: string | null;
    latitude: number;
    longitude: number;
  };
  drug: {
    id: number;
    name: string;
    strength: string;
    form: string;
    activeIngredient: string;
  };
  available: number;
  price: number;
  distanceKm: number | null;
  updatedAt: string;
}

export interface SearchResult {
  query: string;
  matchedDrugs: { id: number; name: string; strength: string; form: string }[];
  results: PharmacyResult[];
  alternatives: PharmacyResult[];
}