import { ApiError, apiClient, createApiClient } from '../src/services/api.js';
import { createShopStore, formatCLP, priceFor } from '../src/services/store.js';
import { authService } from '../src/services/authService.js';
import { cartService } from '../src/services/cartService.js';
import { productService } from '../src/services/productService.js';
import { orderService } from '../src/services/orderService.js';
import { userService } from '../src/services/userService.js';

const user = {
  id: 2,
  name: 'Ana Pérez',
  email: 'ana@example.cl',
  role: 'CUSTOMER',
  phone: '912345678',
};
const session = (accessToken, account = user) => ({ accessToken, user: account });
const json = (data, status = 200) => new Response(JSON.stringify(data), { status });
const product = { id: 42, nombre: 'Polera Vesper', precio: 20000, stock: 4 };
const details = {
  nombre: user.name,
  email: user.email,
  telefono: user.phone,
  direccion: 'Avenida Uno 123',
  comuna: 'Santiago',
  region: 'Metropolitana',
  entrega: 'despacho',
};

describe('Cliente Fetch y renovación JWT', () => {
  it('envía datos JSON, credenciales y protección CSRF al crear la sesión', async () => {
    const fetcher = jasmine.createSpy('fetch').and.resolveTo(json(session('token')));
    const client = createApiClient({ baseUrl: '/api/', fetcher, locks: null });
    await client.signIn('/auth/login', { email: user.email, password: 'secreto de prueba' });
    expect(fetcher).toHaveBeenCalledOnceWith(
      '/api/auth/login',
      jasmine.objectContaining({
        credentials: 'include',
        method: 'POST',
        headers: jasmine.objectContaining({
          'X-Vesper-CSRF': '1',
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ email: user.email, password: 'secreto de prueba' }),
      }),
    );
  });

  it('renueva una vez y reintenta dos peticiones simultáneas con el nuevo JWT', async () => {
    const fetcher = jasmine.createSpy('fetch').and.callFake(async (url, request) => {
      if (url.endsWith('/login')) return json(session('anterior'));
      if (url.endsWith('/refresh')) return json(session('nuevo'));
      if (request.headers.Authorization === 'Bearer anterior') return json({}, 401);
      return json({ ok: true });
    });
    const client = createApiClient({ fetcher, locks: null });
    await client.signIn('/auth/login');
    const results = await Promise.all([
      client.send('/users/me', { auth: true }),
      client.send('/cart', { auth: true }),
    ]);
    expect(results).toEqual([{ ok: true }, { ok: true }]);
    expect(fetcher.calls.allArgs().filter(([url]) => url.endsWith('/refresh')).length).toBe(1);
    expect(
      fetcher.calls.allArgs().filter(([, opts]) => opts.headers.Authorization === 'Bearer nuevo')
        .length,
    ).toBe(2);
  });

  it('rechaza repetir una operación si la renovación cambia la cuenta activa', async () => {
    const nextUser = { ...user, id: 43 };
    const fetcher = jasmine.createSpy('fetch').and.callFake(async (url) => {
      if (url.endsWith('/login')) return json(session('anterior'));
      if (url.endsWith('/refresh')) return json(session('nuevo', nextUser));
      return json({}, 401);
    });
    const client = createApiClient({ fetcher, locks: null });
    const changed = jasmine.createSpy('changed');
    client.onAccountChanged(changed);
    await client.signIn('/auth/login');
    await expectAsync(
      client.send('/cart/items', { auth: true, method: 'POST' }),
    ).toBeRejectedWithError(ApiError, /Cambió la cuenta activa/);
    expect(changed).toHaveBeenCalledOnceWith(nextUser);
    expect(fetcher.calls.count()).toBe(3);
  });

  it('borra el token y notifica cuando la cookie fue revocada', async () => {
    const fetcher = jasmine
      .createSpy('fetch')
      .and.callFake(async (url) =>
        url.endsWith('/login') ? json(session('token')) : json({}, 401),
      );
    const client = createApiClient({ fetcher, locks: null });
    const expired = jasmine.createSpy('expired');
    client.onExpired(expired);
    await client.signIn('/auth/login');
    await expectAsync(client.send('/cart', { auth: true })).toBeRejectedWithError(ApiError);
    expect(expired).toHaveBeenCalledTimes(1);
    await expectAsync(client.send('/users/me', { auth: true })).toBeRejectedWithError(ApiError);
    expect(fetcher.calls.count()).toBe(3);
  });

  it('cierra sesión por HTTP y deja de adjuntar el JWT', async () => {
    const fetcher = jasmine.createSpy('fetch').and.callFake(async (url) => {
      if (url.endsWith('/login')) return json(session('token'));
      if (url.endsWith('/logout')) return new Response(null, { status: 204 });
      return json({ success: true });
    });
    const client = createApiClient({ fetcher, locks: null });
    await client.signIn('/auth/login');
    await client.signOut();
    await client.send('/products', { auth: 'optional' });
    expect(fetcher.calls.argsFor(1)[1].headers.Authorization).toBe('Bearer token');
    expect(fetcher.calls.argsFor(2)[1].headers.Authorization).toBeUndefined();
  });

  it('explica errores de red y conserva la respuesta de validación del servidor', async () => {
    const fetcher = jasmine.createSpy('fetch').and.rejectWith(new TypeError('offline'));
    const client = createApiClient({ fetcher, locks: null });
    await expectAsync(client.send('/products')).toBeRejectedWithError(
      ApiError,
      /No se pudo conectar/,
    );
    fetcher.and.resolveTo(
      json({ message: 'Revisa el stock.', fields: { quantity: 'inválida' } }, 409),
    );
    const error = await client.send('/cart', { auth: 'optional' }).catch((failure) => failure);
    expect(error.message).toBe('Revisa el stock.');
    expect(error.status).toBe(409);
    expect(error.details.fields.quantity).toBe('inválida');
  });
});

describe('Servicios REST de tienda', () => {
  it('lee precio CLP, descuento y filtros a través del servicio de productos', async () => {
    const send = spyOn(apiClient, 'send').and.resolveTo([
      {
        id: 42,
        categoryId: 1,
        category: 'Polera',
        name: product.nombre,
        price: 20000,
        discount: 10,
        effectivePrice: 18000,
        stock: 5,
        imageUrl: 'assets/img/twinpeaks-tee-real.png',
      },
    ]);
    const [result] = await productService.list({ q: 'Twin Peaks', offers: true, available: false });
    expect(send).toHaveBeenCalledWith(
      '/products?q=Twin+Peaks&offers=true&available=false',
      jasmine.any(Object),
    );
    expect(result.nombre).toBe(product.nombre);
    expect(priceFor(result)).toBe(18000);
    expect(priceFor({ precio: 1, descuento: 90 })).toBe(1);
    expect(formatCLP(18000)).toContain('18.000');
  });

  it('combina un carrito de visitante mediante una solicitud autenticada', async () => {
    const send = spyOn(apiClient, 'send').and.resolveTo({
      items: [{ productId: 42, quantity: 2, unitPrice: 18000, subtotal: 36000, available: true }],
    });
    const result = await cartService.merge([{ productId: 42, cantidad: 2 }]);
    expect(send).toHaveBeenCalledOnceWith('/cart/merge', {
      auth: true,
      method: 'POST',
      body: { items: [{ productId: 42, quantity: 2 }] },
    });
    expect(result[0].subtotal).toBe(36000);
    expect(result[0].disponible).toBeTrue();
  });

  it('registra cuentas sin enviar campos de rol', async () => {
    const signIn = spyOn(apiClient, 'signIn').and.resolveTo(session('token'));
    await authService.register({ ...details, password: 'secreto de prueba', role: 'ADMIN' });
    expect(signIn).toHaveBeenCalledOnceWith('/auth/register', {
      name: details.nombre,
      email: details.email,
      password: 'secreto de prueba',
    });
  });

  it('envía el perfil sin campos de rol y convierte los datos de dirección', async () => {
    const bodyAddress = {
      street: details.direccion,
      number: '21',
      apartment: '',
      commune: details.comuna,
      region: details.region,
      postalCode: '',
    };
    const send = spyOn(apiClient, 'send').and.resolveTo({ ...user, address: bodyAddress });
    const updated = await userService.saveProfile({ ...details, numero: '21', role: 'admin' });
    expect(send).toHaveBeenCalledWith(
      '/users/me',
      jasmine.objectContaining({
        method: 'PUT',
        auth: true,
        body: jasmine.objectContaining({ address: bodyAddress }),
      }),
    );
    expect(send.calls.mostRecent().args[1].body.role).toBeUndefined();
    expect(updated.numero).toBe('21');
    expect(updated.role).toBe('usuario');
  });

  it('envía un pedido de visitante con cantidades, simulación y clave idempotente', async () => {
    const send = spyOn(apiClient, 'send').and.resolveTo({ paymentStatus: 'REJECTED', order: null });
    const result = await orderService.checkout(details, {
      fail: true,
      idempotencyKey: 'b0b65868-e861-4271-8055-e0d252359e07',
      guestLines: [{ productId: 42, cantidad: 2, precioUnitario: 1 }],
    });
    expect(send).toHaveBeenCalledOnceWith('/orders', {
      method: 'POST',
      auth: false,
      headers: { 'Idempotency-Key': 'b0b65868-e861-4271-8055-e0d252359e07' },
      body: {
        name: details.nombre,
        email: details.email,
        phone: details.telefono,
        deliveryMethod: 'SHIPPING',
        address: details.direccion,
        commune: details.comuna,
        region: details.region,
        paymentOutcome: 'REJECTED',
        items: [{ productId: 42, quantity: 2 }],
      },
    });
    expect(result.order).toBeNull();
  });
});

describe('Estado de tienda conectado', () => {
  let options;

  beforeEach(() => {
    localStorage.removeItem('vesper_guest_cart');
    options = {
      client: { onExpired() {}, onAccountChanged() {} },
      auth: {
        refresh: jasmine.createSpy('refresh').and.rejectWith(new ApiError('Sesión ausente', 401)),
        login: jasmine.createSpy('login').and.resolveTo(session('token')),
        logout: jasmine.createSpy('logout').and.resolveTo(),
      },
      products: { list: jasmine.createSpy('product list').and.resolveTo([product]) },
      categories: {
        list: jasmine.createSpy('category list').and.resolveTo([{ id: 1, nombre: 'Polera' }]),
      },
      carts: {
        list: jasmine.createSpy('cart list').and.resolveTo([]),
        merge: jasmine.createSpy('merge').and.resolveTo([{ productId: 42, cantidad: 2 }]),
      },
      orders: {
        checkout: jasmine
          .createSpy('checkout')
          .and.resolveTo({ paymentStatus: 'REJECTED', order: null }),
        get: jasmine.createSpy('get').and.resolveTo({ id: 'order-42' }),
      },
    };
  });

  afterEach(() => {
    localStorage.removeItem('vesper_guest_cart');
    sessionStorage.removeItem('vesper_receipt_order-42');
  });

  it('inicia sin datos ficticios, carga el catálogo y borra simulaciones antiguas', async () => {
    localStorage.setItem('vesper_users', 'datos de demostración');
    const shop = createShopStore(options);
    const initial = shop.getSnapshot();
    expect(shop.getSnapshot()).toBe(initial);
    expect(initial.products).toEqual([]);
    const listener = jasmine.createSpy('listener');
    const unsubscribe = shop.subscribe(listener);
    await shop.initialize();
    expect(shop.getSnapshot().products).toEqual([product]);
    expect(shop.getSnapshot().session).toBeNull();
    expect(localStorage.getItem('vesper_users')).toBeNull();
    expect(listener).toHaveBeenCalled();
    unsubscribe();
    listener.calls.reset();
    await shop.getSnapshot().addToCart(product.id);
    expect(listener).not.toHaveBeenCalled();
  });

  it('informa una falla del catálogo y permite volver a consultar al servidor', async () => {
    options.products.list.and.rejectWith(new ApiError('Sin conexión.'));
    const shop = createShopStore(options);
    await shop.initialize();
    expect(shop.getSnapshot().catalogError).toBe('Sin conexión.');
    expect(shop.getSnapshot().products).toEqual([]);
    options.products.list.and.resolveTo([product]);
    await shop.getSnapshot().refreshCatalog();
    expect(shop.getSnapshot().catalogError).toBe('');
    expect(shop.getSnapshot().products).toEqual([product]);
  });

  it('repite una lectura de catálogo pendiente si se confirmó una mutación', async () => {
    let complete;
    options.products.list.and.callFake(
      () =>
        new Promise((resolve) => {
          complete = resolve;
        }),
    );
    const shop = createShopStore(options);
    const first = shop.getSnapshot().refreshCatalog();
    const afterMutation = shop.getSnapshot().refreshCatalog({ force: true });
    options.products.list.and.resolveTo([{ ...product, stock: 1 }]);
    complete([product]);
    await Promise.all([first, afterMutation]);
    expect(options.products.list).toHaveBeenCalledTimes(2);
    expect(shop.getSnapshot().products[0].stock).toBe(1);
  });

  it('distingue una falla de sesión de la navegación anónima y permite reintentar', async () => {
    options.auth.refresh.and.rejectWith(new ApiError('Servicio de sesión no disponible.', 503));
    const shop = createShopStore(options);
    await shop.initialize();
    expect(shop.getSnapshot().sessionError).toContain('no disponible');
    await expectAsync(shop.getSnapshot().addToCart(42)).toBeRejectedWithError(/no disponible/);
    options.auth.refresh.and.resolveTo(session('token'));
    await shop.getSnapshot().restoreSession();
    expect(shop.getSnapshot().sessionError).toBe('');
    expect(shop.getSnapshot().session.id).toBe(user.id);
  });

  it('preserva cambios locales tras una falla de mezcla y permite volver a enviar', async () => {
    options.carts.merge.and.rejectWith(new ApiError('Revisa el stock.', 409));
    const shop = createShopStore(options);
    await shop.initialize();
    await shop.getSnapshot().addToCart(42, 2);
    await shop.getSnapshot().login(user.email, 'secreto de prueba');
    expect(shop.getSnapshot().guestMergeError).toContain('Revisa el stock');
    expect(JSON.parse(localStorage.getItem('vesper_guest_cart'))[0].cantidad).toBe(2);
    options.carts.merge.and.resolveTo([{ productId: 42, cantidad: 2 }]);
    await shop.getSnapshot().retryGuestMerge();
    expect(shop.getSnapshot().guestMergeError).toBe('');
    expect(shop.getSnapshot().cart[0].cantidad).toBe(2);
  });

  it('usa el carrito remoto al iniciar sesión y no persiste datos de la cuenta', async () => {
    options.carts.add = jasmine
      .createSpy('cart add')
      .and.resolveTo([{ productId: 42, cantidad: 1 }]);
    const shop = createShopStore(options);
    await shop.initialize();
    await shop.getSnapshot().login(user.email, 'secreto de prueba');
    await shop.getSnapshot().addToCart(42);
    expect(options.carts.add).toHaveBeenCalledOnceWith(42, 1);
    expect(shop.getSnapshot().cart).toEqual([{ productId: 42, cantidad: 1 }]);
    expect(localStorage.getItem('vesper_guest_cart')).toBeNull();
  });

  it('mantiene un carrito temporal y aplica integridad de cantidades al visitante', async () => {
    const shop = createShopStore(options);
    await shop.initialize();
    await shop.getSnapshot().addToCart(42, 2);
    await shop.getSnapshot().addToCart(42);
    expect(shop.getSnapshot().cart).toEqual([{ productId: 42, cantidad: 3 }]);
    await expectAsync(shop.getSnapshot().addToCart(42, 2)).toBeRejectedWithError(
      /Cantidad no disponible/,
    );
    await expectAsync(shop.getSnapshot().updateQuantity(42, 1.5)).toBeRejectedWithError(
      /Cantidad no disponible/,
    );
    await shop.getSnapshot().updateQuantity(42, 2);
    expect(createShopStore(options).getSnapshot().cart[0].cantidad).toBe(2);
    await shop.getSnapshot().removeFromCart(42);
    expect(shop.getSnapshot().cart).toEqual([]);
  });

  it('restaura la sesión y mezcla el carrito temporal con el de la cuenta', async () => {
    localStorage.setItem('vesper_guest_cart', JSON.stringify([{ productId: 42, cantidad: 2 }]));
    options.auth.refresh.and.resolveTo(session('token'));
    const shop = createShopStore(options);
    await shop.initialize();
    expect(options.carts.list).toHaveBeenCalledTimes(1);
    expect(options.carts.merge).toHaveBeenCalledOnceWith([{ productId: 42, cantidad: 2 }]);
    expect(shop.getSnapshot().session.nombre).toBe(user.name);
    expect(shop.getSnapshot().session.accessToken).toBeUndefined();
    expect(JSON.parse(localStorage.getItem('vesper_guest_cart'))).toEqual([]);
    await shop.getSnapshot().logout();
    expect(shop.getSnapshot().session).toBeNull();
    expect(shop.getSnapshot().cart).toEqual([]);
  });

  it('conserva el carrito si se rechaza el pago y lo vacía tras la aprobación', async () => {
    const shop = createShopStore(options);
    await shop.initialize();
    await shop.getSnapshot().addToCart(42);
    await shop.getSnapshot().checkout(details, { fail: true, idempotencyKey: 'rechazo' });
    expect(shop.getSnapshot().checkoutDraft).toEqual(details);
    expect(shop.getSnapshot().cart.length).toBe(1);
    options.orders.checkout.and.resolveTo({
      paymentStatus: 'APPROVED',
      order: { id: 'order-42' },
      receiptToken: 'receipt-secret',
    });
    await shop.getSnapshot().checkout(details, { fail: false, idempotencyKey: 'aprobado' });
    expect(shop.getSnapshot().cart).toEqual([]);
    expect(shop.getSnapshot().checkoutDraft).toBeNull();
    expect(options.products.list).toHaveBeenCalledTimes(2);
    const reloaded = createShopStore(options);
    expect(sessionStorage.getItem('vesper_receipt_order-42')).toBeNull();
    await shop.getSnapshot().getOrder('order-42');
    await reloaded.getSnapshot().getOrder('order-42');
    expect(options.orders.get.calls.argsFor(0)).toEqual(['order-42', 'receipt-secret', undefined]);
    expect(options.orders.get.calls.argsFor(1)).toEqual(['order-42', undefined, undefined]);
  });
});
