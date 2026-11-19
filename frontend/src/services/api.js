// Axios instance + one function per backend endpoint.
// Pages never call axios directly – they use these functions.
import axios from 'axios';

const TOKEN_KEY = 'gamevault_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const http = axios.create({
  // In development Vite proxies /api to the backend. Set VITE_API_URL for other setups.
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

// Attach the JWT to every request.
http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Unwrap { success, data } and turn errors into readable messages.
http.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const apiError = err.response?.data?.error;
    const message = apiError
      ? [apiError.message, ...(apiError.details || [])].join(' · ')
      : err.code === 'ECONNABORTED'
        ? 'The server took too long to respond'
        : 'Cannot reach the GameVault server. Is the backend running?';
    const e = new Error(message);
    e.status = err.response?.status;
    if (e.status === 401 && tokenStore.get()) window.dispatchEvent(new Event('gamevault:unauthorized'));
    return Promise.reject(e);
  }
);

const data = (p) => p.then((r) => r.data);
const withMessage = (p) => p.then((r) => ({ data: r.data, message: r.message }));

export const authApi = {
  login: (login, password) => withMessage(http.post('/auth/login', { login, password })),
  register: (body) => withMessage(http.post('/auth/register', body)),
  me: () => data(http.get('/auth/me')),
  updateMe: (body) => withMessage(http.put('/auth/me', body)),
};

export const gamesApi = {
  list: (params) => data(http.get('/games', { params })),
  get: (id) => data(http.get(`/games/${id}`)),
  create: (body) => withMessage(http.post('/games', body)),
  update: (id, body) => withMessage(http.put(`/games/${id}`, body)),
  remove: (id) => withMessage(http.delete(`/games/${id}`)),
  developers: () => data(http.get('/developers')),
  publishers: () => data(http.get('/publishers')),
};

export const genresApi = {
  list: () => data(http.get('/genres')),
  create: (genre_name) => withMessage(http.post('/genres', { genre_name })),
  update: (id, genre_name) => withMessage(http.put(`/genres/${id}`, { genre_name })),
  remove: (id) => withMessage(http.delete(`/genres/${id}`)),
};

export const cartApi = {
  get: () => data(http.get('/cart')),
  add: (gameId) => withMessage(http.post('/cart', { gameId })),
  remove: (gameId) => withMessage(http.delete(`/cart/${gameId}`)),
  clear: () => withMessage(http.delete('/cart')),
};

export const ordersApi = {
  checkout: () => withMessage(http.post('/orders/checkout')),
  list: () => data(http.get('/orders')),
  get: (id) => data(http.get(`/orders/${id}`)),
};

export const libraryApi = {
  list: (params) => data(http.get('/library', { params })),
};

export const wishlistApi = {
  list: () => data(http.get('/wishlist')),
  add: (gameId) => withMessage(http.post('/wishlist', { gameId })),
  remove: (gameId) => withMessage(http.delete(`/wishlist/${gameId}`)),
};

export const reviewsApi = {
  forGame: (gameId) => data(http.get(`/games/${gameId}/reviews`)),
  mine: () => data(http.get('/reviews/mine')),
  create: (gameId, body) => withMessage(http.post(`/games/${gameId}/reviews`, body)),
  update: (id, body) => withMessage(http.put(`/reviews/${id}`, body)),
  remove: (id) => withMessage(http.delete(`/reviews/${id}`)),
};

export const adminApi = {
  dashboard: () => data(http.get('/admin/dashboard')),
  users: (params) => data(http.get('/admin/users', { params })),
  setRole: (id, role) => withMessage(http.patch(`/admin/users/${id}/role`, { role })),
  orders: (params) => data(http.get('/admin/orders', { params })),
};
