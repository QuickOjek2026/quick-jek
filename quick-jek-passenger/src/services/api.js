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
  forgotPassword: (identifier) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ identifier }) }),
  logout: (token) =>
    request('/auth/logout', { method: 'POST' }, token),
  me: (token) =>
    request('/auth/me', { method: 'GET' }, token),
  tariffsAndPromos: () =>
    request('/services/tariffs', { method: 'GET' }),
  getMapPoints: () =>
    request('/map-points', { method: 'GET' }),
  topUpWallet: (amount, token) =>
    request('/wallet/topup', { method: 'POST', body: JSON.stringify({ amount }) }, token),
  listTopupRequests: (token) =>
    request('/wallet/topup-requests', { method: 'GET' }, token),
  createTopupRequest: (payload, token) =>
    request('/wallet/topup-request', { method: 'POST', body: JSON.stringify(payload) }, token),
  walletTransactions: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/wallet/transactions${qs ? `?${qs}` : ''}`, { method: 'GET' }, token);
  },
  rateOrder: (orderId, rating, review, token) =>
    request(`/orders/${orderId}/rate`, { method: 'POST', body: JSON.stringify({ rating, review }) }, token),
  tipOrder: (orderId, amount, token) =>
    request(`/orders/${orderId}/tip`, { method: 'POST', body: JSON.stringify({ amount }) }, token),
  complainOrder: (orderId, subject, token) =>
    request(`/orders/${orderId}/complain`, { method: 'POST', body: JSON.stringify({ subject }) }, token),
  endOrderChat: (orderId, token) =>
    request(`/chat/order/${orderId}/end`, { method: 'POST' }, token),
  getTicketChat: (ticketId, token) =>
    request(`/chat/ticket/${ticketId}`, { method: 'GET' }, token),
  sendTicketChat: (ticketId, message, token) =>
    request(`/chat/ticket/${ticketId}`, { method: 'POST', body: JSON.stringify({ message }) }, token),
  confirmTicketResolved: (ticketId, token) =>
    request(`/tickets/${ticketId}/confirm-resolved`, { method: 'POST' }, token),
  getOrderChat: (orderId, token) =>
    request(`/chat/order/${orderId}`, { method: 'GET' }, token),
  sendOrderChat: (orderId, message, token) =>
    request(`/chat/order/${orderId}`, { method: 'POST', body: JSON.stringify({ message }) }, token),
  getSupportChat: (token) =>
    request('/chat/support', { method: 'GET' }, token),
  sendSupportChat: (message, token) =>
    request('/chat/support', { method: 'POST', body: JSON.stringify({ message }) }, token),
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
