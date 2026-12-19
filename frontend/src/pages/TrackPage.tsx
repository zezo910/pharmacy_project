import { useState } from 'react';
import type { FormEvent } from 'react';
import { trackReservation } from '../api/track';
import type { ReservationStatus, TrackedReservation } from '../api/track';

// What each status means for the customer, in plain words.
const STATUS_TEXT: Record<ReservationStatus, string> = {
  PENDING: 'Waiting for you at the pharmacy. Show this code when you pick it up.',
  COLLECTED: 'Collected. You already picked up this medicine.',
  CANCELLED: 'Cancelled. The pharmacy released this reservation.',
  EXPIRED: 'Expired. It was not collected in time.',
};

// F9: the customer types the code they got after reserving and sees its status.
export function TrackPage() {
  const [code, setCode] = useState('');
  const [data, setData] = useState<TrackedReservation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      setData(await trackReservation(trimmed));
    } catch (err) {
      setError((err as Error).message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <p className="subtitle">Type the code you got when you reserved your medicine</p>

      <form onSubmit={handleSubmit} className="search-form">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Reservation code (e.g. PL-3F2A9B7C1D0E)"
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Checking…' : 'Track'}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {data && (
        <div className="result-card track-card">
          <div className="pharmacy-name">
            {data.code} <span className={`badge status-${data.status.toLowerCase()}`}>{data.status}</span>
          </div>
          <p>{STATUS_TEXT[data.status]}</p>
          <div className="meta">
            <span>
              {data.quantity} × {data.drug.name} {data.drug.strength} ({data.drug.form})
            </span>
          </div>
          <div className="address">
            {data.pharmacy.name}, {data.pharmacy.address}
            {data.pharmacy.phone && <> · 📞 {data.pharmacy.phone}</>}
          </div>
          <div className="meta">
            <span>Reserved {new Date(data.createdAt).toLocaleString()}</span>
          </div>
        </div>
      )}
    </>
  );
}
