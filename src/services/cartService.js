import { api } from './api.js';

const lineView = (item) => ({
  productId: item.productId,
  cantidad: item.quantity,
  precioUnitario: Number(item.unitPrice),
  subtotal: Number(item.subtotal),
  disponible: item.available,
});

async function request(path = '', options = {}) {
  const cart = await api('/cart' + path, { auth: true, ...options });
  return cart.items.map(lineView);
}

export const cartService = {
  list: () => request(),
  add: (productId, quantity) =>
    request('/items', { method: 'POST', body: { productId, quantity } }),
  update: (productId, quantity) =>
    request(`/items/${productId}`, { method: 'PUT', body: { quantity } }),
  remove: (productId) => request(`/items/${productId}`, { method: 'DELETE' }),
  merge: (lines) =>
    request('/merge', {
      method: 'POST',
      body: {
        items: lines.map(({ productId, cantidad }) => ({ productId, quantity: cantidad })),
      },
    }),
};
