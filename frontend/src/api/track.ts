import { API_BASE } from './search';

export type ReservationStatus = 'PENDING' | 'COLLECTED' | 'CANCELLED' | 'EXPIRED';

// F9: what GET /reservations/track/:code returns.
export interface TrackedReservation {
  code: string;
  status: ReservationStatus;
  quantity: number;
  createdAt: string;
  updatedAt: string;
  drug: { name: string; strength: string; form: string };
  pharmacy: { name: string; address: string; phone: string | null; latitude: number; longitude: number };
}

export async function trackReservation(code: string): Promise<TrackedReservation> {
  const res = await fetch(`${API_BASE}/reservations/track/${encodeURIComponent(code)}`);
  if (res.status === 404) throw new Error('No reservation with this code. Check it and try again.');
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? `Tracking failed (${res.status})`);
  }
  return res.json();
}

export async function cancelReservation(
  code: string,
  customerPhone: string,
): Promise<{ code: string; status: 'CANCELLED' }> {
  const res = await fetch(
    `${API_BASE}/reservations/track/${encodeURIComponent(code)}/cancel`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerPhone }),
    },
  );

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message;
    throw new Error(message ?? `Cancellation failed (${res.status})`);
  }

  return res.json();
}