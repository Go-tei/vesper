import { api } from './api.js';

export const productView = (product) => ({
  id: product.id,
  categoryId: product.categoryId,
  nombre: product.name,
  categoria: product.category,
  descripcion: product.description,
  precio: Number(product.price),
  precioFinal: product.effectivePrice == null ? undefined : Number(product.effectivePrice),
  descuento: product.discount,
  stock: product.stock,
  imagen: product.imageUrl,
  activo: product.active,
});

export const productService = {
  async list(filters = {}, { signal } = {}) {
    const query = new URLSearchParams(
      Object.entries(filters).filter(([, value]) => value !== ''),
    ).toString();
    return (await api('/products' + (query ? `?${query}` : ''), { signal })).map(productView);
  },
  async get(id, { signal } = {}) {
    return productView(await api(`/products/${encodeURIComponent(id)}`, { signal }));
  },
};
