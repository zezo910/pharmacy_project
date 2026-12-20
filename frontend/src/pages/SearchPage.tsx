import { useState } from 'react';
import { SearchBar } from '../components/SearchBar';
import { MapView } from '../components/MapView';
import { ResultList } from '../components/ResultList';
import { CategoryFilter } from '../components/CategoryFilter';
import { searchDrugs } from '../api/search';
import type { SearchResult } from '../api/types';

function getLocation(): Promise<{ lat: number; lng: number } | undefined> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(undefined);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(undefined),
      { timeout: 5000 },
    );
  });
}

export function SearchPage() {
  const [data, setData] = useState<SearchResult | null>(null);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runSearch(drug: string, categorySlug: string | null) {
    if (!drug.trim() && !categorySlug) {
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const location = await getLocation();
      setData(await searchDrugs(drug, location, categorySlug));
    } catch (err) {
      setError((err as Error).message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(drug: string) {
    setQuery(drug);
    void runSearch(drug, selectedCategory);
  }

  function handleCategorySelect(slug: string | null) {
    setSelectedCategory(slug);
    void runSearch(query, slug);
  }

  const title = data?.query
    ? `Sample results for ${data.query}`
    : 'Available medicines in this category';

  return (
    <div className="app">
      <h1>PharmaLink</h1>
      <p className="subtitle">Explore medicine availability across Egypt</p>

      <aside className="demo-notice" role="note">
        <strong>University project preview</strong>
        <span>
          Pharmacy locations, prices and inventory are simulated. Not for real medicine purchases
          or treatment decisions.
        </span>
      </aside>

      <SearchBar onSubmit={handleSearch} loading={loading} />
      <CategoryFilter
        selectedSlug={selectedCategory}
        disabled={loading}
        onSelect={handleCategorySelect}
      />

      {error && <p className="error">{error}</p>}

      {data && data.results.length > 0 && (
        <>
          <h2 className="section-title">{title}</h2>
          <MapView items={data.results} />
          <ResultList items={data.results} />
        </>
      )}

      {data && data.results.length === 0 && data.alternatives.length > 0 && (
        <>
          <p className="not-available">
            <strong>{data.query}</strong> has no available sample stock. Here are catalog matches
            with the same active ingredient, strength and form. Ask a pharmacist before making any
            real substitution.
          </p>
          <MapView items={data.alternatives} />
          <ResultList items={data.alternatives} />
        </>
      )}

      {data && data.results.length === 0 && data.alternatives.length === 0 && (
        <p className="empty">No sample results were found for this search and category filter.</p>
      )}
    </div>
  );
}