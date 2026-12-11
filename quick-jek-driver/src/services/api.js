import { API_BASE_URL } from '../config';

async function request(path, options = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Terjadi kesalahan server');
    }
    return data;
  } catch (err) {
    return { _offline: true, error: err.message };
  }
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
  toggleOnline: (is_online, token) =>
    request('/driver/toggle-online', { method: 'POST', body: JSON.stringify({ is_online }) }, token),
  payout: (token) =>
    request('/driver/payout', { method: 'POST' }, token),
  updateBank: (payload, token) =>
    request('/driver/bank', { method: 'PUT', body: JSON.stringify(payload) }, token),
  changePassword: (old_password, new_password, token) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify({ old_password, new_password }) }, token),
  closeAccount: (token) =>
    request('/driver/account', { method: 'DELETE' }, token),
};
