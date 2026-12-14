import { API_BASE_URL } from '../config';

async function request(path, options = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Server error (${res.status})`);
  }
  return data;
}

export const PassengerApi = {
  login: (identifier, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password, role: 'customer' }),
    }),
  register: (payload) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ ...payload, role: 'customer' }),
    }),
  logout: (token) =>
    request('/auth/logout', { method: 'POST' }, token),
  me: (token) =>
    request('/auth/me', { method: 'GET' }, token),
  tariffsAndPromos: () =>
    request('/services/tariffs', { method: 'GET' }),
  topUpWallet: (amount, token) =>
    request('/wallet/topup', { method: 'POST', body: JSON.stringify({ amount }) }, token),
  listOrders: (token) =>
    request('/orders', { method: 'GET' }, token),
  createOrder: (payload, token) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload) }, token),
  getOrder: (orderId, token) =>
    request(`/orders/${orderId}`, { method: 'GET' }, token),
  cancelOrder: (orderId, token) =>
    request(`/orders/${orderId}/cancel`, { method: 'POST' }, token),
  toggleBiometric: (enabled, token) =>
    request('/auth/biometric', { method: 'POST', body: JSON.stringify({ enabled }) }, token),
  togglePickupBarcode: (enabled, token) =>
    request('/auth/pickup-barcode', { method: 'POST', body: JSON.stringify({ enabled }) }, token),
  changePassword: (old_password, new_password, token) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify({ old_password, new_password }) }, token),
};
