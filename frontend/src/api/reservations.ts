
import { API_BASE } from './search';

export interface CreateReservationData {
  stockItemId: number;
  customerName: string;
  customerPhone: string;
  quantity: number;
}

export interface CreatedReservation {
  id: number;
  code: string;
  status: string;
  quantity: number;
}

export async function createReservation(
  data: CreateReservationData,
): Promise<CreatedReservation> {
  const response = await fetch(`${API_BASE}/reservations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);

    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message;

    throw new Error(message ?? `Reservation failed (${response.status})`);
  }

  return response.json();
}
