
import type { PharmacyResult } from '../api/types';
import { pharmacyDisplay } from './pharmacyDisplay';
import { ReservationForm } from './ReservationForm';

export function ResultList({ items }: { items: PharmacyResult[] }) {
  return (
    <ul className="result-list">
      {items.map((item) => (
        <li key={item.stockItemId} className="result-card">
          <div className="pharmacy-name">
            {pharmacyDisplay(item.pharmacy).name}
          </div>

          <div className="address">
            {pharmacyDisplay(item.pharmacy).address}
          </div>

          <div className="meta">
            <span>
              {item.drug.name} {item.drug.strength} ({item.drug.form})
            </span>

            <span className="badge badge-available">
              {item.available} sample units
            </span>

            <span className="badge badge-price">
              {item.price} EGP (sample)
            </span>

            {item.distanceKm !== null && (
              <span>{item.distanceKm.toFixed(1)} km away</span>
            )}
          </div>

          <ReservationForm
            stockItemId={item.stockItemId}
            available={item.available}
          />
        </li>
      ))}
    </ul>
  );
}
