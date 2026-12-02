function proxyError(status, code, message) {
  return Response.json(
    { status, code, message, fieldErrors: {} },
    {
      status,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}

export async function onRequest({ request, env }) {
  let upstream;
  try {
    upstream = new URL(env.API_ORIGIN);
    if (
      upstream.protocol !== 'https:' ||
      upstream.username ||
      upstream.password ||
      upstream.pathname !== '/' ||
      upstream.search ||
      upstream.hash
    ) {
      throw new Error('Invalid API origin');
    }
  } catch {
    return proxyError(503, 'SERVICE_UNAVAILABLE', 'El servicio de la tienda no está configurado.');
  }

  const incoming = new URL(request.url);
  if (incoming.pathname !== '/api' && !incoming.pathname.startsWith('/api/')) {
    return proxyError(404, 'NOT_FOUND', 'El recurso solicitado no existe.');
  }
  upstream.pathname = incoming.pathname;
  upstream.search = incoming.search;

  const headers = new Headers(request.headers);
  for (const header of [
    'Host',
    'Forwarded',
    'X-Forwarded-Host',
    'X-Forwarded-Port',
    'X-Forwarded-Proto',
    'X-Forwarded-Prefix',
    'X-Forwarded-For',
  ]) {
    headers.delete(header);
  }

  try {
    const response = await fetch(new Request(upstream, request), { headers, redirect: 'manual' });
    const forwarded = new Response(response.body, response);
    forwarded.headers.set('Cache-Control', 'no-store');
    return forwarded;
  } catch {
    return proxyError(
      502,
      'BAD_GATEWAY',
      'No se pudo contactar con la tienda. Inténtalo nuevamente.',
    );
  }
}
