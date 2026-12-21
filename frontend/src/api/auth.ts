import { API_BASE } from './search';

export interface Pharmacist {
  id: number;
  name: string;
  email: string;
  pharmacyId: number;
}

interface LoginResponse {
  accessToken: string;
  pharmacist: Pharmacist;
}

export async function login(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message;

    throw new Error(message ?? 'Login failed');
  }

  localStorage.setItem('pharmacistToken', body.accessToken);

  return body as LoginResponse;
}

export function logout() {
  localStorage.removeItem('pharmacistToken');
}