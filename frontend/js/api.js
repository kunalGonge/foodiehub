/**
 * api.js — Centralised HTTP client for FoodieHub frontend.
 * All API calls go through these helpers so auth headers,
 * base URL, and error handling are handled in one place.
 */

const BASE_URL = 'http://localhost:5000/api';

// ── Token helpers ─────────────────────────────────────────
export const getToken = () => localStorage.getItem('fh_token');
export const setToken = (t) => localStorage.setItem('fh_token', t);
export const removeToken = () => localStorage.removeItem('fh_token');

export const getUser = () => {
  const raw = localStorage.getItem('fh_user');
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
};
export const setUser  = (u) => localStorage.setItem('fh_user', JSON.stringify(u));
export const removeUser = ()  => localStorage.removeItem('fh_user');

export const isLoggedIn = () => !!getToken();
export const isAdmin    = () => { const u = getUser(); return u && u.role === 'admin'; };

// ── Core fetch wrapper ────────────────────────────────────
async function request(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const json = await res.json().catch(() => ({ success: false, message: 'Invalid server response' }));

  if (!res.ok) {
    // If 401, clear stale session
    if (res.status === 401) {
      removeToken(); removeUser();
    }
    throw Object.assign(new Error(json.message || 'Request failed'), { status: res.status, json });
  }
  return json;
}

const api = {
  get:    (path)         => request(path, { method: 'GET' }),
  post:   (path, body)   => request(path, { method: 'POST',   body: JSON.stringify(body) }),
  put:    (path, body)   => request(path, { method: 'PUT',    body: JSON.stringify(body) }),
  delete: (path)         => request(path, { method: 'DELETE' }),
};

// ── Auth ──────────────────────────────────────────────────
export const authAPI = {
  register: (data)   => api.post('/auth/register', data),
  login:    (data)   => api.post('/auth/login',    data),
  getMe:    ()       => api.get('/auth/me'),
  updateMe: (data)   => api.put('/auth/me',        data),
};

// ── Restaurants ───────────────────────────────────────────
export const restaurantAPI = {
  getAll:    (params = {}) => api.get('/restaurants?' + new URLSearchParams(params)),
  getFeatured: ()          => api.get('/restaurants/featured'),
  getById:   (id)          => api.get(`/restaurants/${id}`),
  create:    (data)        => api.post('/restaurants', data),
  update:    (id, data)    => api.put(`/restaurants/${id}`, data),
  delete:    (id)          => api.delete(`/restaurants/${id}`),
};

// ── Foods ─────────────────────────────────────────────────
export const foodAPI = {
  getAll:  (params = {}) => api.get('/foods?' + new URLSearchParams(params)),
  getById: (id)          => api.get(`/foods/${id}`),
  create:  (data)        => api.post('/foods', data),
  update:  (id, data)    => api.put(`/foods/${id}`, data),
  delete:  (id)          => api.delete(`/foods/${id}`),
};

// ── Categories ────────────────────────────────────────────
export const categoryAPI = {
  getAll:  ()       => api.get('/categories'),
  getById: (id)     => api.get(`/categories/${id}`),
  create:  (data)   => api.post('/categories', data),
  update:  (id, d)  => api.put(`/categories/${id}`, d),
  delete:  (id)     => api.delete(`/categories/${id}`),
};

// ── Cart ──────────────────────────────────────────────────
export const cartAPI = {
  get:       ()              => api.get('/cart'),
  add:       (foodItemId, quantity) => api.post('/cart/add', { foodItemId, quantity }),
  update:    (foodItemId, quantity) => api.put(`/cart/item/${foodItemId}`, { quantity }),
  remove:    (foodItemId)    => api.delete(`/cart/item/${foodItemId}`),
  clear:     ()              => api.delete('/cart'),
};

// ── Orders ────────────────────────────────────────────────
export const orderAPI = {
  create:         (data)     => api.post('/orders', data),
  getMyOrders:    (params={}) => api.get('/orders/my?' + new URLSearchParams(params)),
  getById:        (id)       => api.get(`/orders/${id}`),
  cancel:         (id)       => api.put(`/orders/${id}/cancel`),
  getAll:         (params={}) => api.get('/orders?' + new URLSearchParams(params)),
  updateStatus:   (id, status, note) => api.put(`/orders/${id}/status`, { status, note }),
};

// ── Reviews ───────────────────────────────────────────────
export const reviewAPI = {
  getByRestaurant: (id, params={}) => api.get(`/reviews/restaurant/${id}?` + new URLSearchParams(params)),
  create:          (data)          => api.post('/reviews', data),
  update:          (id, data)      => api.put(`/reviews/${id}`, data),
  delete:          (id)            => api.delete(`/reviews/${id}`),
};

export default api;
