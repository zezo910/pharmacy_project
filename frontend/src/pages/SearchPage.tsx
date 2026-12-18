import { useState } from 'react';
import { SearchBar } from '../components/SearchBar';
import { MapView } from '../components/MapView';
import { ResultList } from '../components/ResultList';
import { searchDrugs } from '../api/search';
import type { SearchResult } from '../api/types';

function getLocation(): Promise<{ lat: number; lng: number } | undefined> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(undefined);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(undefined), // لو العميل رفض، نكمل البحث من غير مكان
      { timeout: 5000 },
    );
  });
}



export function SearchPage() {
  const [data, setData] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(drug: string) {
  setLoading(true);
  setError(null);
  try {
    const location = await getLocation();
    setData(await searchDrugs(drug, location));
  } catch (err) {
    setError((err as Error).message);
    setData(null);
  } finally {
    setLoading(false);
  }
  }

  return (
    <div className="app">
      <h1>PharmaLink</h1>
      <p className="subtitle">Find a pharmacy near you that has your medicine</p>

      <SearchBar onSubmit={handleSearch} loading={loading} />

      {error && <p className="error">{error}</p>}

      {data && data.results.length > 0 && (
        <>
          <h2 className="section-title">Pharmacies that have {data.query}</h2>
          <MapView items={data.results} />
          <ResultList items={data.results} />
        </>
      )}

      {data && data.results.length === 0 && data.alternatives.length > 0 && (
        <>
          <p className="not-available">
            <strong>{data.query}</strong> is not available — here are alternatives
            with the same active ingredient.
          </p>
          <MapView items={data.alternatives} />
          <ResultList items={data.alternatives} />
        </>
      )}

      {data && data.results.length === 0 && data.alternatives.length === 0 && (
        <p className="empty">
          No pharmacy has <strong>{data.query}</strong>, and no alternatives were found.
        </p>
      )}
    </div>
  );
}