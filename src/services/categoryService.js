import { api } from './api.js';

export const categoryService = {
  async list() {
    return (await api('/categories')).map(({ id, name, slug }) => ({ id, nombre: name, slug }));
  },
};
