import { useEffect, useState } from 'react';
import { fetchCategories } from '../api/categories';
import type { CategorySummary } from '../api/categories';

const CATEGORY_ICONS: Record<string, string> = {
  pill: '💊',
  thermometer: '🌡️',
  stomach: '🫃',
  vitamin: '🍊',
  cream: '🧴',
  allergy: '🤧',
};

interface Props {
  selectedSlug: string | null;
  disabled: boolean;
  onSelect: (slug: string | null) => void;
}

export function CategoryFilter({ selectedSlug, disabled, onSelect }: Props) {
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchCategories()
      .then((result) => {
        if (!cancelled) setCategories(result);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (categories.length === 0) return null;

  return (
    <div className="category-filter" aria-label="Filter by category">
      <span className="category-filter-label">Category</span>
      <div className="category-filter-chips">
        <button
          type="button"
          className={selectedSlug === null ? 'selected' : ''}
          aria-pressed={selectedSlug === null}
          disabled={disabled}
          onClick={() => onSelect(null)}
        >
          All
        </button>

        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            className={selectedSlug === category.slug ? 'selected' : ''}
            aria-pressed={selectedSlug === category.slug}
            disabled={disabled}
            onClick={() => onSelect(selectedSlug === category.slug ? null : category.slug)}
          >
            <span aria-hidden="true">{CATEGORY_ICONS[category.icon ?? ''] ?? '💊'}</span>
            {category.name}
            <span className="category-filter-count">{category.availableDrugCount}</span>
          </button>
        ))}
      </div>
    </div>
  );
}