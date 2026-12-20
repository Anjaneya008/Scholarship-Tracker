import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Attach the login token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token has expired, log the student out
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthRoute = (err.config?.url || '').startsWith('/auth');
    if (err.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem('token');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const getErrorMessage = (err) =>
  err.response?.data?.message || err.message || 'Something went wrong';

export default api;