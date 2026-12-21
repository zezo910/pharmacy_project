
import { useState } from 'react';
import type { FormEvent } from 'react';
import { createReservation } from '../api/reservations';

interface ReservationFormProps {
  stockItemId: number;
  available: number;
}

export function ReservationForm({
  stockItemId,
  available,
}: ReservationFormProps) {
  const [showForm, setShowForm] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reservationCode, setReservationCode] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    setLoading(true);
    setError('');

    try {
      const reservation = await createReservation({
        stockItemId,
        customerName,
        customerPhone,
        quantity,
      });

      setReservationCode(reservation.code);
      setShowForm(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (reservationCode) {
    return (
      <p className="reservation-success">
        Reservation created! Your code: <strong>{reservationCode}</strong>
      </p>
    );
  }

  return (
    <div className="reservation-form-container">
      <button
        type="button"
        onClick={() => setShowForm(!showForm)}
        disabled={available < 1}
      >
        {showForm ? 'Close' : 'Reserve'}
      </button>

      {showForm && (
        <form onSubmit={handleSubmit} className="reservation-form">
          <input
            type="text"
            placeholder="Your name"
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            maxLength={100}
            required
          />

          <input
            type="tel"
            placeholder="Phone number (01XXXXXXXXX)"
            value={customerPhone}
            onChange={(event) => setCustomerPhone(event.target.value)}
            pattern="01[0-9]{9}"
            required
          />

          <input
            type="number"
            min={1}
            max={available}
            value={quantity}
            onChange={(event) => setQuantity(Number(event.target.value))}
            required
          />

          {error && <p className="error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'Reserving...' : 'Confirm Reservation'}
          </button>
        </form>
      )}
    </div>
  );
}
