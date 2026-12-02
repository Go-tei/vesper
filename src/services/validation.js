export const validEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.trim().length <= 150;

export const validName = (value) => value.trim().length >= 3 && value.trim().length <= 100;

export const validPhone = (value) =>
  /^\+?[\d\s()-]+$/.test(value.trim()) && /^\d{8,15}$/.test(value.replace(/\D/g, ''));

export const validPassword = (value) =>
  value.length >= 8 && new TextEncoder().encode(value).length <= 72;

export const addressAutocomplete = {
  direccion: 'street-address',
  numero: 'address-line2',
  departamento: 'address-line3',
  comuna: 'address-level2',
  region: 'address-level1',
  codigoPostal: 'postal-code',
};
