import type { PharmacyResult } from '../api/types';

export function ResultList({ items }: { items: PharmacyResult[] }) {
  return (
    <ul className="result-list">
      {items.map((item) => (
        <li key={item.stockItemId} className="result-card">
          <div className="pharmacy-name">{item.pharmacy.name}</div>
          <div className="address">{item.pharmacy.address}</div>
          <div className="meta">
            <span>{item.drug.name} {item.drug.strength} ({item.drug.form})</span>
            <span className="badge badge-available">{item.available} in stock</span>
            <span className="badge badge-price">{item.price} EGP</span>
            {item.distanceKm !== null && <span>{item.distanceKm.toFixed(1)} km away</span>}
            {item.pharmacy.phone && <span>📞 {item.pharmacy.phone}</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}