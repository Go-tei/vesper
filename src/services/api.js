const configuredBase = import.meta.env?.VITE_API_URL || '/api';
const csrf = { 'X-Vesper-CSRF': '1' };

export class ApiError extends Error {
  constructor(message, status = 0, details = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const fallbackMessages = {
  400: 'Revisa los datos ingresados.',
  401: 'Tu sesión no está disponible. Ingresa nuevamente.',
  403: 'No tienes permiso para realizar esta acción.',
  404: 'No se encontró el recurso solicitado.',
  409: 'Los datos cambiaron o ya existe un registro con estos datos.',
};

export function createApiClient({
  baseUrl = configuredBase,
  fetcher = (...args) => fetch(...args),
  locks = globalThis.navigator?.locks,
} = {}) {
  let accessToken;
  let userId;
  let pendingRefresh;
  let onExpired = () => {};
  let onAccountChanged = () => {};

  async function request(path, { method = 'GET', body, signal, headers, token } = {}) {
    let response;
    try {
      response = await fetcher(baseUrl.replace(/\/$/, '') + path, {
        method,
        signal,
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          ...(path.startsWith('/auth/') && method === 'POST' && csrf),
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
          ...(token && { Authorization: `Bearer ${token}` }),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new ApiError('No se pudo conectar con VESPER. Revisa tu conexión y reintenta.');
    }

    if (response.status === 204) return undefined;
    const data = await response.json().catch(() => undefined);
    if (!response.ok)
      throw new ApiError(
        data?.message ||
          data?.detail ||
          fallbackMessages[response.status] ||
          'El servicio no pudo procesar la solicitud. Intenta nuevamente.',
        response.status,
        data || {},
      );
    if (data === undefined)
      throw new ApiError('El servicio devolvió una respuesta inesperada. Intenta nuevamente.');
    return data;
  }

  function runSessionRequest(callback) {
    return locks ? locks.request('vesper-session-cookie', callback) : callback();
  }

  function remember(session) {
    if (!session?.accessToken || !session.user)
      throw new ApiError('El servicio devolvió una sesión incompleta.');
    accessToken = session.accessToken;
    userId = session.user.id;
    return session;
  }

  function refresh() {
    if (!pendingRefresh) {
      pendingRefresh = runSessionRequest(async () => {
        const previousUser = userId;
        const session = remember(await request('/auth/refresh', { method: 'POST' }));
        if (previousUser != null && previousUser !== userId) onAccountChanged(session.user);
        return session;
      })
        .catch((error) => {
          if (error.status === 401 || error.status === 403) {
            accessToken = undefined;
            userId = undefined;
            onExpired();
          }
          throw error;
        })
        .finally(() => {
          pendingRefresh = undefined;
        });
    }
    return pendingRefresh;
  }

  return {
    refresh,
    onExpired(listener) {
      onExpired = listener;
    },
    onAccountChanged(listener) {
      onAccountChanged = listener;
    },
    async signIn(path, body) {
      await pendingRefresh?.catch(() => {});
      return runSessionRequest(async () => remember(await request(path, { method: 'POST', body })));
    },
    async signOut() {
      await pendingRefresh?.catch(() => {});
      return runSessionRequest(async () => {
        await request('/auth/logout', { method: 'POST', token: accessToken });
        accessToken = undefined;
        userId = undefined;
      });
    },
    async send(path, { auth = false, ...options } = {}) {
      const token = auth ? accessToken : undefined;
      const requestUserId = userId;
      if (auth === true && !token) throw new ApiError(fallbackMessages[401], 401);
      try {
        return await request(path, { ...options, token });
      } catch (error) {
        if (error.status !== 401 || !token || options.signal?.aborted) throw error;
        if (token === accessToken) await refresh();
        if (!accessToken) throw error;
        if (requestUserId !== userId)
          throw new ApiError('Cambió la cuenta activa. Revisa tu sesión antes de reintentar.', 409);
        return request(path, { ...options, token: accessToken });
      }
    },
  };
}

export const apiClient = createApiClient();
export const api = (path, options) => apiClient.send(path, options);
