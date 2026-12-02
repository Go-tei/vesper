import { apiClient, ApiError } from './api.js';
import { authService } from './authService.js';
import { cartService } from './cartService.js';
import { categoryService } from './categoryService.js';
import { orderService } from './orderService.js';
import { productService } from './productService.js';
import { userService, userView } from './userService.js';

const guestKey = 'vesper_guest_cart';
const sameId = (left, right) => String(left) === String(right);
const currency = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});
export const formatCLP = (value) => currency.format(Number(value) || 0);
export const priceFor = (product) =>
  product.precioFinal ??
  Math.max(1, Math.round(product.precio * (1 - (product.descuento || 0) / 100)));

function cleanLegacyStorage() {
  try {
    for (const key of ['vesper_store_v2', 'vesper_users', 'vesper_products', 'vesper_cart'])
      localStorage.removeItem(key);
    sessionStorage.removeItem('vesper_session');
  } catch {
    // El almacenamiento del navegador puede estar deshabilitado.
  }
}

function savedGuestCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(guestKey));
    if (!Array.isArray(parsed)) return [];
    const lines = new Map();
    for (const { productId, cantidad } of parsed) {
      if (
        Number.isSafeInteger(productId) &&
        productId > 0 &&
        Number.isInteger(cantidad) &&
        cantidad > 0 &&
        cantidad <= 20
      )
        lines.set(productId, { productId, cantidad });
    }
    return [...lines.values()];
  } catch {
    return [];
  }
}

export function createShopStore({
  client = apiClient,
  auth = authService,
  carts = cartService,
  products = productService,
  categories = categoryService,
  users = userService,
  orders = orderService,
} = {}) {
  const listeners = new Set();
  const receipts = new Map();
  let guestCart = savedGuestCart();
  let sessionEpoch = 0;
  let startup;
  let pendingCatalog;
  let pendingSession;
  let state = {
    products: [],
    categories: [],
    cart: guestCart,
    session: null,
    sessionLoading: true,
    sessionError: '',
    catalogLoading: true,
    catalogError: '',
    cartLoading: false,
    cartError: '',
    guestMergeError: '',
    checkoutDraft: null,
    ...{
      refreshCatalog,
      restoreSession,
      loadCart,
      retryGuestMerge,
      login,
      register,
      logout,
      saveProfile,
      addToCart,
      updateQuantity,
      removeFromCart,
      checkout,
      getOrder,
      listOrders: (options) => orders.listMine(options),
      getProduct: (id, options) => products.get(id, options),
    },
  };

  function patch(update) {
    state = { ...state, ...update };
    listeners.forEach((listener) => listener());
  }

  function setGuestCart(lines) {
    guestCart = lines;
    try {
      localStorage.setItem(guestKey, JSON.stringify(lines));
    } catch {
      // El carrito sigue disponible en esta pestaña.
    }
  }

  client.onExpired(() => {
    sessionEpoch += 1;
    patch({
      session: null,
      cart: guestCart,
      cartLoading: false,
      cartError: '',
      guestMergeError: '',
      checkoutDraft: null,
    });
  });

  client.onAccountChanged((user) => {
    if (!pendingSession) void acceptSession(user);
  });

  function refreshCatalog({ force = false } = {}) {
    if (force && pendingCatalog) return pendingCatalog.then(() => refreshCatalog());
    if (!pendingCatalog) {
      patch({ catalogLoading: true, catalogError: '' });
      pendingCatalog = Promise.all([products.list(), categories.list()])
        .then(([items, groups]) => patch({ products: items, categories: groups }))
        .catch((error) => patch({ catalogError: error.message }))
        .finally(() => {
          pendingCatalog = undefined;
          patch({ catalogLoading: false });
        });
    }
    return pendingCatalog;
  }

  async function loadCart() {
    if (!state.session) return;
    const epoch = sessionEpoch;
    patch({ cartLoading: true, cartError: '' });
    try {
      const cart = await carts.list();
      if (epoch === sessionEpoch) patch({ cart });
    } catch (error) {
      if (epoch === sessionEpoch) patch({ cartError: error.message });
    } finally {
      if (epoch === sessionEpoch) patch({ cartLoading: false });
    }
  }

  async function retryGuestMerge() {
    if (!state.session || !guestCart.length) return;
    const epoch = sessionEpoch;
    patch({ cartLoading: true, guestMergeError: '' });
    try {
      const cart = await carts.merge(guestCart);
      if (epoch !== sessionEpoch) return;
      setGuestCart([]);
      patch({ cart, cartError: '' });
    } catch (error) {
      if (epoch === sessionEpoch)
        patch({
          guestMergeError: `No se pudo incorporar el carrito de visitante. ${error.message}`,
        });
    } finally {
      if (epoch === sessionEpoch) patch({ cartLoading: false });
    }
  }

  async function acceptSession(user) {
    const session = userView(user);
    const epoch = ++sessionEpoch;
    patch({
      session,
      sessionLoading: false,
      sessionError: '',
      cart: [],
      cartLoading: true,
      cartError: '',
      guestMergeError: '',
      checkoutDraft: null,
    });
    await loadCart();
    if (epoch === sessionEpoch) await retryGuestMerge();
    return session;
  }

  function restoreSession() {
    if (!pendingSession) {
      patch({ sessionLoading: true, sessionError: '' });
      pendingSession = auth
        .refresh()
        .then(({ user }) => acceptSession(user))
        .catch((error) => {
          if (error.status !== 401) patch({ sessionError: error.message });
        })
        .finally(() => {
          pendingSession = undefined;
          patch({ sessionLoading: false });
        });
    }
    return pendingSession;
  }

  async function login(email, password) {
    const { user } = await auth.login(email, password);
    return acceptSession(user);
  }

  async function register(data) {
    const { user } = await auth.register(data);
    return acceptSession(user);
  }

  async function logout() {
    await auth.logout();
    sessionEpoch += 1;
    patch({
      session: null,
      cart: guestCart,
      cartLoading: false,
      cartError: '',
      guestMergeError: '',
      checkoutDraft: null,
    });
  }

  async function saveProfile(data) {
    const epoch = sessionEpoch;
    const user = await users.saveProfile(data);
    if (epoch === sessionEpoch) patch({ session: user });
    return user;
  }

  function checkCartSession() {
    if (state.sessionLoading || state.cartLoading || state.sessionError)
      throw new ApiError(
        state.sessionError || 'Estamos verificando tu sesión. Intenta en unos segundos.',
      );
  }

  function checkQuantity(productId, quantity, currentProduct) {
    const product = currentProduct || state.products.find((entry) => sameId(entry.id, productId));
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > Math.min(20, product?.stock ?? 0))
      throw new ApiError(
        'Cantidad no disponible. Revisa el stock (máximo 20 unidades por producto).',
      );
  }

  async function changeCart(write, updateGuest) {
    checkCartSession();
    const epoch = sessionEpoch;
    if (state.session) {
      const cart = await write();
      if (epoch === sessionEpoch) patch({ cart });
    } else {
      setGuestCart(updateGuest());
      patch({ cart: guestCart });
    }
  }

  function addToCart(productId, quantity = 1, currentProduct) {
    return changeCart(
      () => carts.add(productId, quantity),
      () => {
        const existing = guestCart.find((line) => sameId(line.productId, productId));
        const total = (existing?.cantidad || 0) + quantity;
        if (!Number.isInteger(quantity) || quantity < 1) checkQuantity(productId, 0);
        checkQuantity(productId, total, currentProduct);
        const lines = guestCart.filter((line) => !sameId(line.productId, productId));
        return [...lines, { productId, cantidad: total }];
      },
    );
  }

  function updateQuantity(productId, quantity) {
    return changeCart(
      () => carts.update(productId, quantity),
      () => {
        checkQuantity(productId, quantity);
        return guestCart.map((line) =>
          sameId(line.productId, productId) ? { ...line, cantidad: quantity } : line,
        );
      },
    );
  }

  function removeFromCart(productId) {
    return changeCart(
      () => carts.remove(productId),
      () => guestCart.filter((line) => !sameId(line.productId, productId)),
    );
  }

  async function checkout(details, options) {
    checkCartSession();
    const epoch = sessionEpoch;
    const isGuest = !state.session;
    const result = await orders.checkout(details, {
      ...options,
      guestLines: isGuest ? guestCart : undefined,
    });
    if (result.order) {
      if (result.receiptToken) {
        receipts.set(result.order.id, result.receiptToken);
      }
      if (epoch === sessionEpoch) {
        if (isGuest) setGuestCart([]);
        patch({ cart: [], checkoutDraft: null });
      }
      void refreshCatalog({ force: true });
    } else if (result.paymentStatus === 'REJECTED' && epoch === sessionEpoch) {
      patch({ checkoutDraft: details });
    }
    return result;
  }

  function getOrder(id, options) {
    return orders.get(id, receipts.get(id), options);
  }

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    initialize() {
      if (!startup) {
        cleanLegacyStorage();
        startup = Promise.all([refreshCatalog(), restoreSession()]);
      }
      return startup;
    },
  };
}

export const store = createShopStore();
