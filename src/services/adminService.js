import { api } from './api.js';

const request = (path, method = 'GET', body) => api(path, { method, body, auth: true });

export const adminService = {
  dashboard: () => request('/admin/dashboard'),
  products: () => request('/products'),
  product: (id) => request(`/products/${encodeURIComponent(id)}`),
  saveProduct: (id, data) =>
    id
      ? request(`/products/${encodeURIComponent(id)}`, 'PUT', data)
      : request('/products', 'POST', data),
  deleteProduct: (id) => request(`/products/${encodeURIComponent(id)}`, 'DELETE'),
  categories: () => request('/categories'),
  saveCategory: (id, data) =>
    id
      ? request(`/categories/${encodeURIComponent(id)}`, 'PUT', data)
      : request('/categories', 'POST', data),
  deleteCategory: (id) => request(`/categories/${encodeURIComponent(id)}`, 'DELETE'),
  users: () => request('/users'),
  user: (id) => request(`/users/${encodeURIComponent(id)}`),
  saveUser: (id, data) =>
    id ? request(`/users/${encodeURIComponent(id)}`, 'PUT', data) : request('/users', 'POST', data),
  deleteUser: (id) => request(`/users/${encodeURIComponent(id)}`, 'DELETE'),
  orders: () => request('/admin/orders'),
  order: (id) => request(`/orders/${encodeURIComponent(id)}`),
  updateOrderStatus: (id, status) =>
    request(`/admin/orders/${encodeURIComponent(id)}/status`, 'PATCH', { status }),
  sales: () => request('/admin/reports/sales'),
  stock: () => request('/admin/reports/stock'),
};
