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
    const err = new Error(data.message || `Server error (${res.status})`);
    err.status = res.status;
    err.sessionExpired = Boolean(data.session_expired);
    throw err;
  }
  return data;
}

export const DriverApi = {
  login: (identifier, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password, role: 'driver' }),
    }),
  register: (payload) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ ...payload, role: 'driver' }),
    }),
  forgotPassword: (identifier) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ identifier }) }),
  tariffsConfig: () =>
    request('/services/tariffs', { method: 'GET' }),
  walletTransactions: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/wallet/transactions${qs ? `?${qs}` : ''}`, { method: 'GET' }, token);
  },
  rateOrder: (orderId, rating, review, token) =>
    request(`/orders/${orderId}/rate`, { method: 'POST', body: JSON.stringify({ rating, review }) }, token),
  cancelNoShow: (orderId, token) =>
    request(`/driver/orders/${orderId}/cancel-noshow`, { method: 'POST' }, token),
  getTicketChat: (ticketId, token) =>
    request(`/chat/ticket/${ticketId}`, { method: 'GET' }, token),
  sendTicketChat: (ticketId, message, token) =>
    request(`/chat/ticket/${ticketId}`, { method: 'POST', body: JSON.stringify({ message }) }, token),
  logout: (token) =>
    request('/auth/logout', { method: 'POST' }, token),
  updateLocation: (lat, lng, token) =>
    request('/driver/location', { method: 'POST', body: JSON.stringify({ lat, lng }) }, token),
  incomingOrders: (token) =>
    request('/driver/incoming-orders', { method: 'GET' }, token),
  listOrders: (token) =>
    request('/orders', { method: 'GET' }, token),
  toggleOnline: (is_online, token) =>
    request('/driver/toggle-online', { method: 'POST', body: JSON.stringify({ is_online }) }, token),
  acceptOrder: (orderId, token) =>
    request(`/driver/orders/${orderId}/accept`, { method: 'POST' }, token),
  rejectOrder: (orderId, token) =>
    request(`/driver/orders/${orderId}/reject`, { method: 'POST' }, token),
  verifyBarcode: (orderId, barcode, token) =>
    request(`/orders/${orderId}/verify-barcode`, { method: 'POST', body: JSON.stringify({ barcode }) }, token),
  updateOrderStatus: (orderId, status, token) =>
    request(`/orders/${orderId}/status`, { method: 'POST', body: JSON.stringify({ status }) }, token),
  payout: (token) =>
    request('/driver/payout', { method: 'POST' }, token),
  updateBank: (payload, token) =>
    request('/driver/bank', { method: 'PUT', body: JSON.stringify(payload) }, token),
  changePassword: (old_password, new_password, token) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify({ old_password, new_password }) }, token),
  closeAccount: (token) =>
    request('/driver/account', { method: 'DELETE' }, token),
  getOrderChat: (orderId, token) =>
    request(`/chat/order/${orderId}`, { method: 'GET' }, token),
  sendOrderChat: (orderId, message, token) =>
    request(`/chat/order/${orderId}`, { method: 'POST', body: JSON.stringify({ message }) }, token),
  getSupportChat: (token) =>
    request('/chat/support', { method: 'GET' }, token),
  sendSupportChat: (message, token) =>
    request('/chat/support', { method: 'POST', body: JSON.stringify({ message }) }, token),
};
