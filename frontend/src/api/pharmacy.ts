import { API_BASE } from './search';

export interface PendingReservation {
  id: number;
  code: string;
  customerName: string;
  customerPhone: string;
  quantity: number;
  status: string;
  createdAt: string;
  stockItem: {
    id: number;
    drug: {
      id: number;
      name: string;
      strength: string;
      form: string;
    };
  };
}

async function pharmacyRequest(path: string, method = 'GET') {
  const token = localStorage.getItem('pharmacistToken');

  if (!token) {
    throw new Error('Please login first');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message;

    throw new Error(message ?? `Request failed (${response.status})`);
  }

  return body;
}

export function getPendingReservations(): Promise<PendingReservation[]> {
  return pharmacyRequest('/pharmacy/reservations');
}

export function collectReservation(id: number) {
  return pharmacyRequest(`/reservations/${id}/collect`, 'PATCH');
}

export function cancelReservation(id: number) {
  return pharmacyRequest(`/reservations/${id}/cancel`, 'PATCH');
}