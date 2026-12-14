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

export const AdminApi = {
  login: (identifier, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password, role: 'admin' }),
    }),
  logout: (token) => request('/auth/logout', { method: 'POST' }, token),
  poll: (token) => request('/admin/poll', { method: 'GET' }, token),
  overview: (token) => request('/admin/overview', { method: 'GET' }, token),
  verifyUser: (id, action, token) =>
    request(`/admin/users/${id}/verify`, { method: 'POST', body: JSON.stringify({ action }) }, token),
  toggleUserActive: (id, token) =>
    request(`/admin/users/${id}/toggle-active`, { method: 'POST' }, token),
  resetUserPassword: (id, token) =>
    request(`/admin/users/${id}/reset-password`, { method: 'POST' }, token),
  updateDriverPhotos: (id, payload, token) =>
    request(`/admin/users/${id}/photos`, { method: 'POST', body: JSON.stringify(payload) }, token),
  approveTopup: (id, token) =>
    request(`/admin/topups/${id}/approve`, { method: 'POST' }, token),
  rejectTopup: (id, token) =>
    request(`/admin/topups/${id}/reject`, { method: 'POST' }, token),
  updateTopupQr: (payload, token) =>
    request('/admin/topup-qr', { method: 'POST', body: JSON.stringify(payload) }, token),
  updateOrderTimeout: (minutes, token) =>
    request('/admin/order-timeout', { method: 'POST', body: JSON.stringify({ minutes }) }, token),
  updateAppFee: (enabled, amount, token) =>
    request('/admin/app-fee', { method: 'POST', body: JSON.stringify({ enabled, amount }) }, token),
  updateOperationalRules: (payload, token) =>
    request('/admin/operational-rules', { method: 'POST', body: JSON.stringify(payload) }, token),
  sendTicketChat: (ticketId, message, token) =>
    request(`/admin/tickets/${ticketId}/chat`, { method: 'POST', body: JSON.stringify({ message }) }, token),
  replySupportChat: (userId, message, token) =>
    request(`/admin/support-chat/${userId}/reply`, { method: 'POST', body: JSON.stringify({ message }) }, token),
  storeMapPoint: (payload, token) =>
    request('/admin/map-points', { method: 'POST', body: JSON.stringify(payload) }, token),
  deleteMapPoint: (id, token) =>
    request(`/admin/map-points/${id}`, { method: 'DELETE' }, token),
};
