import { API_BASE } from '../../api/search';

export interface Customer {
  id: number;
  name: string;
  email: string;
}

interface LoginResult {
  accessToken: string;
  expiresIn: number;
  customer: Customer;
}

type Credentials = { email: string; password: string; name?: string };

// Keep the customer token in this tab's memory only. The pharmacist has a separate session.
let session: { token: string; expiresAt: number } | undefined;

export function sessionExpiry() {
  if (session && Date.now() >= session.expiresAt) session = undefined;
  return session?.expiresAt;
}

async function callApi(path: string, method: 'GET' | 'POST', body?: Credentials, token?: string) {
  let response: Response;
  try {
    response = await fetch(API_BASE.replace(/\/+$/, '') + '/customer-auth/' + path, {
      method,
      cache: 'no-store',
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error('Could not reach PharmaLink. Check your connection and try again.');
  }
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && token && session?.token === token) session = undefined;
    const message = Array.isArray(result?.message) ? result.message[0] : result?.message;
    throw new Error(response.status >= 500 || typeof message !== 'string'
      ? 'Account service is unavailable. Please try again shortly.'
      : message);
  }
  if (!result) throw new Error('Unexpected account response. Please try again.');
  return result;
}

export async function authenticate(mode: 'login' | 'register', credentials: Credentials) {
  const result: LoginResult = await callApi(mode, 'POST', credentials);
  if (!result?.accessToken || !result.customer?.email || !Number.isFinite(result.expiresIn)) {
    throw new Error('Could not verify this account. Please try again.');
  }
  session = { token: result.accessToken, expiresAt: Date.now() + result.expiresIn * 1000 };
  return result.customer;
}

export async function loadCustomer(): Promise<Customer> {
  const token = session?.token;
  if (!token) throw new Error('Please sign in again.');
  return callApi('me', 'GET', undefined, token);
}

export async function signOut(): Promise<void> {
  const token = session?.token;
  session = undefined;
  if (token) await callApi('logout', 'POST', undefined, token);
}
