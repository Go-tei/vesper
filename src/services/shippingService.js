import { api } from './api.js';

const starken = '/shipping/starken';

export const starkenService = {
  cities: ({ signal } = {}) => api(`${starken}/cities`, { signal }),

  branches: (cityCode, { signal } = {}) =>
    api(`${starken}/branches?cityCode=${encodeURIComponent(cityCode)}`, { signal }),

  quote: (packageDetails, { signal } = {}) =>
    api(`${starken}/quote`, { method: 'POST', body: packageDetails, signal }),
};
