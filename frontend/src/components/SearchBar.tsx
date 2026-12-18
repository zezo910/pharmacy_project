import { useState } from 'react';
import type { FormEvent } from 'react';

interface Props {
  onSubmit: (drug: string) => void;
  loading: boolean;
}

export function SearchBar({ onSubmit, loading }: Props) {
  const [query, setQuery] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) return;   // backend rejects <2 chars with 400
    onSubmit(trimmed);
  }

  return (
    <form onSubmit={handleSubmit} className="search-form">
  <input
    type="text"
    value={query}
    onChange={(e) => setQuery(e.target.value)}
    placeholder="Search a medicine (e.g. Panadol)"
  />
  <button type="submit" disabled={loading}>
    {loading ? 'Searching…' : 'Search'}
  </button>
</form>
  );
}