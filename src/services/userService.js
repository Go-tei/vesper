import { api } from './api.js';

export const userView = (user) => ({
  id: user.id,
  nombre: user.name,
  email: user.email,
  role: user.role === 'ADMIN' ? 'admin' : 'usuario',
  telefono: user.phone || '',
  direccion: user.address?.street || '',
  numero: user.address?.number || '',
  departamento: user.address?.apartment || '',
  comuna: user.address?.commune || '',
  region: user.address?.region || '',
  codigoPostal: user.address?.postalCode || '',
});

export const userService = {
  async saveProfile(data) {
    const body = {
      name: data.nombre.trim(),
      email: data.email.trim(),
      phone: data.telefono.trim(),
      password: data.password || undefined,
      currentPassword: data.currentPassword || undefined,
      address: data.direccion.trim()
        ? {
            street: data.direccion.trim(),
            number: data.numero?.trim() || '',
            apartment: data.departamento?.trim() || '',
            commune: data.comuna.trim(),
            region: data.region.trim(),
            postalCode: data.codigoPostal?.trim() || '',
          }
        : null,
    };
    return userView(await api('/users/me', { method: 'PUT', body, auth: true }));
  },
};
