import { useCallback, useEffect, useState } from 'react';
import {
  cancelReservation,
  collectReservation,
  getPendingReservations,
} from '../api/pharmacy';
import type { PendingReservation } from '../api/pharmacy';
import { logout } from '../api/auth';

export function PharmacistDashboardPage() {
  const [reservations, setReservations] = useState<PendingReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState<number | null>(null);

  const loadReservations = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getPendingReservations();
      setReservations(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReservations();
  }, [loadReservations]);

  async function handleAction(
    id: number,
    action: 'collect' | 'cancel',
  ) {
    setActionId(id);
    setError('');

    try {
      if (action === 'collect') {
        await collectReservation(id);
      } else {
        await cancelReservation(id);
      }

      await loadReservations();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setActionId(null);
    }
  }

  function handleLogout() {
    logout();
    window.location.hash = '#pharmacist';
  }

  return (
    <div className="app">
      <div className="dashboard-header">
        <h1>Pharmacist Dashboard</h1>
        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div className="dashboard-heading">
        <h2>Pending Reservations</h2>
        <button type="button" onClick={() => void loadReservations()}>
          Refresh
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p>Loading reservations...</p>
      ) : reservations.length === 0 ? (
        <p>No pending reservations.</p>
      ) : (
        <div className="dashboard-list">
          {reservations.map((reservation) => (
            <div className="dashboard-card" key={reservation.id}>
              <h3>{reservation.stockItem.drug.name}</h3>

              <p>
                {reservation.stockItem.drug.strength} (
                {reservation.stockItem.drug.form})
              </p>

              <p>
                <strong>Reservation code:</strong> {reservation.code}
              </p>

              <p>
                <strong>Customer:</strong> {reservation.customerName}
              </p>

              <p>
                <strong>Phone:</strong> {reservation.customerPhone}
              </p>

              <p>
                <strong>Quantity:</strong> {reservation.quantity}
              </p>

              <p>
                <strong>Date:</strong>{' '}
                {new Date(reservation.createdAt).toLocaleString()}
              </p>

              <div className="dashboard-actions">
                <button
                  type="button"
                  disabled={actionId !== null}
                  onClick={() => void handleAction(reservation.id, 'collect')}
                >
                  {actionId === reservation.id ? 'Please wait...' : 'Collect'}
                </button>

                <button
                  type="button"
                  disabled={actionId !== null}
                  onClick={() => void handleAction(reservation.id, 'cancel')}
                >
                  Cancel
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}