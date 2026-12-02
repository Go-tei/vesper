import { api, apiClient } from './api.js';

export const authService = {
  register({ nombre, email, password }) {
    return apiClient.signIn('/auth/register', {
      name: nombre.trim(),
      email: email.trim(),
      password,
    });
  },
  login(email, password) {
    return apiClient.signIn('/auth/login', { email: email.trim(), password });
  },
  refresh: () => apiClient.refresh(),
  logout: () => apiClient.signOut(),
  me: () => api('/auth/me', { auth: true }),
};
