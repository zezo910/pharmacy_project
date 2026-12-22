import { useState } from 'react';
import type { FormEvent } from 'react';
import { cancelReservation, trackReservation } from '../api/track';
import type { ReservationStatus, TrackedReservation } from '../api/track';

// What each status means for the customer, in plain words.
const STATUS_TEXT: Record<ReservationStatus, string> = {
  PENDING: 'Waiting for you at the pharmacy. Show this code when you pick it up.',
  COLLECTED: 'Collected. You already picked up this medicine.',
  CANCELLED: 'Cancelled. This reservation is no longer active.',
  EXPIRED: 'Expired. It was not collected in time.',
};

// F9: the customer types the code they got after reserving and sees its status.
export function TrackPage() {
  const [code, setCode] = useState('');
  const [data, setData] = useState<TrackedReservation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [customerPhone, setCustomerPhone] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setCancelError(null);
    setCancelSuccess(null);
    setCustomerPhone('');
    try {
      setData(await trackReservation(trimmed));
    } catch (err) {
      setError((err as Error).message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(e: FormEvent) {
    e.preventDefault();
    if (!data || data.status !== 'PENDING') return;

    const phone = customerPhone.trim();
    if (!/^01\d{9}$/.test(phone)) {
      setCancelError('Enter the 11-digit mobile number used for this reservation.');
      return;
    }

    const confirmed = window.confirm(
      'Cancel this reservation? The medicine will become available to other customers.',
    );
    if (!confirmed) return;

    setCancelling(true);
    setCancelError(null);
    setCancelSuccess(null);

    try {
      const result = await cancelReservation(data.code, phone);
      setData({
        ...data,
        status: result.status,
        updatedAt: new Date().toISOString(),
      });
      setCustomerPhone('');
      setCancelSuccess('Your reservation has been cancelled.');
    } catch (err) {
      setCancelError((err as Error).message);

      // If someone else collected or cancelled it first, show the new status.
      try {
        setData(await trackReservation(data.code));
      } catch {
        // Keep the current card if refreshing the status also fails.
      }
    } finally {
      setCancelling(false);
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

          {cancelSuccess && <p className="success">{cancelSuccess}</p>}

          {data.status === 'PENDING' && (
            <form onSubmit={handleCancel} className="cancel-reservation">
              <label htmlFor="cancel-phone">
                Need to cancel? Enter the mobile number used for this reservation.
              </label>
              <div className="cancel-reservation-row">
                <input
                  id="cancel-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  disabled={cancelling}
                />
                <button type="submit" disabled={cancelling}>
                  {cancelling ? 'Cancelling…' : 'Cancel reservation'}
                </button>
              </div>
              {cancelError && <p className="error">{cancelError}</p>}
            </form>
          )}
        </div>
      )}
    </>
  );
}