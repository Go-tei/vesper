import { api } from './api.js';

export const contactService = {
  send: (data) => api('/contact', { method: 'POST', body: data }),
  list: () => api('/admin/contact', { auth: true }),
  updateStatus: (id, status) =>
    api(`/admin/contact/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      auth: true,
      body: { status },
    }),
};
