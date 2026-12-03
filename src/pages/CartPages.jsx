import { useCallback, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { useAsyncResource } from '../context/useAsyncResource';
import { formatCLP, priceFor } from '../services/store';
import { addressAutocomplete, validEmail, validName, validPhone } from '../services/validation';
import { PageTitle } from '../components/Layout';
import Field from '../components/Field';
import Feedback from '../components/Feedback';
import LoadState from '../components/LoadState';
import StarkenQuotePanel from '../components/StarkenQuotePanel';

const shippingCost = 3990;

export function cartLines(cart, products) {
  return cart.map((item) => {
    const product = products.find((entry) => String(entry.id) === String(item.productId));
    const precioUnitario = item.precioUnitario ?? (product ? priceFor(product) : 0);
    return {
      ...item,
      product: product || { id: item.productId, nombre: `Producto #${item.productId}`, stock: 0 },
      precioUnitario,
      subtotal: item.subtotal ?? precioUnitario * item.cantidad,
      disponible: item.disponible ?? Boolean(product && product.stock >= item.cantidad),
    };
  });
}

function QuantityInput({ product, cantidad, busy, onSave }) {
  const [draft, setDraft] = useState(null);
  return (
    <input
      className="form-control qty-control"
      type="number"
      aria-label={`Cantidad de ${product.nombre}`}
      min="1"
      max={Math.min(20, product.stock)}
      value={draft ?? cantidad}
      disabled={busy || !product.stock}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        if (draft !== null && Number(draft) !== cantidad) void onSave(Number(draft));
        setDraft(null);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
    />
  );
}

function cartState(shop) {
  return {
    loading: shop.sessionLoading || shop.cartLoading || shop.catalogLoading,
    loadError: shop.sessionError || shop.cartError || shop.catalogError,
    retry: shop.sessionError
      ? shop.restoreSession
      : shop.cartError
        ? shop.loadCart
        : shop.refreshCatalog,
  };
}

export function CartPage() {
  const shop = useShop();
  const { cart, products, updateQuantity, removeFromCart, guestMergeError, retryGuestMerge } = shop;
  const { loading, loadError, retry } = cartState(shop);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lines = cartLines(cart, products);
  const total = lines.reduce((sum, item) => sum + item.subtotal, 0);

  async function change(operation) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await operation();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="container">
      <PageTitle eyebrow="01 / TU SELECCIÓN" title="Carrito" />
      <Feedback message={error} />
      <LoadState loading={loading} error={loadError} retry={retry} label="Cargando carrito…" />
      {guestMergeError && (
        <div className="mb-3">
          <Feedback message={guestMergeError} />
          <button
            className="btn btn-outline-dark"
            type="button"
            disabled={loading}
            onClick={retryGuestMerge}
          >
            Reintentar incorporar carrito
          </button>
        </div>
      )}
      {!loading &&
        !loadError &&
        (!lines.length ? (
          <div className="empty-state">
            Tu carrito está vacío. <Link to="/productos">Explorar el catálogo</Link>
          </div>
        ) : (
          <div className="row g-4">
            <div className="col-lg-8">
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Precio</th>
                      <th>Cantidad</th>
                      <th>Subtotal</th>
                      <th>
                        <span className="visually-hidden">Acciones</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map(({ product, cantidad, disponible, precioUnitario, subtotal }) => (
                      <tr key={product.id}>
                        <td>
                          <Link className="cart-product" to={`/productos/${product.id}`}>
                            {product.imagen && <img src={product.imagen} alt="" />}
                            <strong>{product.nombre}</strong>
                          </Link>
                          {!disponible && (
                            <p className="small mb-0">Cantidad sin stock disponible.</p>
                          )}
                        </td>
                        <td>{formatCLP(precioUnitario)}</td>
                        <td>
                          <QuantityInput
                            product={product}
                            cantidad={cantidad}
                            busy={busy}
                            onSave={(quantity) =>
                              change(() => updateQuantity(product.id, quantity))
                            }
                          />
                        </td>
                        <td>{formatCLP(subtotal)}</td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            aria-label={`Quitar ${product.nombre}`}
                            disabled={busy}
                            onClick={() => change(() => removeFromCart(product.id))}
                          >
                            Quitar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Link className="d-inline-block mt-3" to="/productos">
                ← Seguir explorando
              </Link>
            </div>
            <aside className="col-lg-4">
              <div className="panel cart-summary">
                <h2 className="h4">Resumen</h2>
                <p className="d-flex justify-content-between">
                  <span>Subtotal</span>
                  <strong>{formatCLP(total)}</strong>
                </p>
                <p className="small">El despacho se calcula en el siguiente paso.</p>
                {lines.every((line) => line.disponible) && (
                  <Link className="btn btn-vesper w-100" to="/checkout">
                    Continuar al checkout
                  </Link>
                )}
              </div>
            </aside>
          </div>
        ))}
    </section>
  );
}
export function CheckoutPage() {
  const shop = useShop();
  const { loading, loadError, retry } = cartState(shop);
  if (loading || loadError)
    return (
      <section className="container">
        <PageTitle title="Checkout" />
        <LoadState loading={loading} error={loadError} retry={retry} label="Cargando pedido…" />
      </section>
    );
  return <CheckoutForm key={shop.session?.id ?? 'guest'} shop={shop} />;
}

function checkoutKey() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

function CheckoutForm({ shop }) {
  const { session, cart, products, checkout, checkoutDraft } = shop;
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState(
    () =>
      (location.state?.retry && checkoutDraft) || {
        nombre: session?.nombre || '',
        email: session?.email || '',
        telefono: session?.telefono || '',
        direccion: [
          session?.direccion,
          session?.numero,
          session?.departamento && `Depto. ${session.departamento}`,
        ]
          .filter(Boolean)
          .join(' '),
        comuna: session?.comuna || '',
        region: session?.region || '',
        entrega: 'despacho',
      },
  );
  const [payment, setPayment] = useState('exitoso');
  const [quotingStarken, setQuotingStarken] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const pending = useRef(null);
  const lines = cartLines(cart, products);
  const subtotal = lines.reduce((sum, item) => sum + item.subtotal, 0);
  const envio = data.entrega === 'despacho' ? shippingCost : 0;

  async function submit(event) {
    event.preventDefault();
    if (
      quotingStarken ||
      busy ||
      pending.current?.submitting ||
      !lines.every((line) => line.disponible)
    )
      return;

    const validation = {};
    if (!validName(data.nombre)) validation.nombre = 'Ingresa un nombre de 3 a 100 caracteres.';
    if (!validEmail(data.email))
      validation.email = 'Ingresa un correo válido, por ejemplo nombre@correo.cl.';
    if (!validPhone(data.telefono))
      validation.telefono = 'Ingresa un teléfono válido con 8 a 15 dígitos.';
    if (data.entrega === 'despacho') {
      if (data.direccion.trim().length < 5 || data.direccion.trim().length > 200)
        validation.direccion = 'Ingresa una dirección de 5 a 200 caracteres.';
      if (data.comuna.trim().length < 2 || data.comuna.trim().length > 200)
        validation.comuna = 'Ingresa una comuna de 2 a 200 caracteres.';
      if (data.region.trim().length < 2 || data.region.trim().length > 200)
        validation.region = 'Ingresa una región de 2 a 200 caracteres.';
    }

    setErrors(validation);
    setError('');
    if (Object.keys(validation).length) return;

    const signature = JSON.stringify([
      data,
      payment,
      cart.map(({ productId, cantidad }) => [productId, cantidad]),
    ]);
    const idempotencyKey =
      pending.current?.signature === signature ? pending.current.key : checkoutKey();
    pending.current = { signature, key: idempotencyKey, submitting: true };
    setBusy(true);
    try {
      const result = await checkout(data, { fail: payment === 'fallido', idempotencyKey });
      if (result.paymentStatus === 'REJECTED') navigate('/pago-error');
      else navigate(`/compra/${result.order.id}`, { replace: true });
      pending.current = null;
    } catch (failure) {
      pending.current.submitting = false;
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  if (!busy && (!lines.length || !lines.every((line) => line.disponible)))
    return <Navigate to="/carrito" replace />;
  return (
    <section className="container">
      <PageTitle eyebrow="02 / ENTREGA Y PAGO" title="Checkout">
        Completa tus datos para preparar tu pedido.
      </PageTitle>
      <div className="row g-4">
        <div className="col-lg-8">
          <form className="panel" onSubmit={submit} noValidate>
            <Feedback message={error} />
            <h2 className="h4 mb-3">Datos de contacto</h2>
            <div className="row">
              {[
                ['nombre', 'Nombre', 'text'],
                ['email', 'Correo', 'email'],
                ['telefono', 'Teléfono', 'tel'],
              ].map(([name, label, type]) => (
                <div className="col-md-6" key={name}>
                  <Field
                    name={name}
                    label={label}
                    type={type}
                    value={data[name]}
                    error={errors[name]}
                    onChange={(e) => setData({ ...data, [name]: e.target.value })}
                    autoComplete={name === 'nombre' ? 'name' : name === 'email' ? 'email' : 'tel'}
                    required
                  />
                </div>
              ))}
            </div>
            <h2 className="h4">Entrega</h2>
            <label htmlFor="entrega" className="form-label">
              Método de entrega
            </label>
            <select
              id="entrega"
              className="form-select mb-3"
              value={quotingStarken ? 'starken' : data.entrega}
              disabled={busy}
              onChange={(event) => {
                const delivery = event.target.value;
                setQuotingStarken(delivery === 'starken');
                setError('');
                if (delivery !== 'starken') setData({ ...data, entrega: delivery });
              }}
            >
              <option value="despacho">Despacho a domicilio — {formatCLP(shippingCost)}</option>
              <option value="retiro">Retiro en Santiago — gratis</option>
              <option value="starken">Starken — solo cotización</option>
            </select>
            {quotingStarken ? (
              <StarkenQuotePanel />
            ) : data.entrega === 'despacho' ? (
              <div className="row">
                {[
                  ['direccion', 'Dirección'],
                  ['comuna', 'Comuna'],
                  ['region', 'Región'],
                ].map(([name, label]) => (
                  <div className={name === 'direccion' ? 'col-12' : 'col-md-6'} key={name}>
                    <Field
                      name={name}
                      label={label}
                      value={data[name]}
                      error={errors[name]}
                      autoComplete={addressAutocomplete[name]}
                      onChange={(e) => setData({ ...data, [name]: e.target.value })}
                      required
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="small">
                Retiro de demostración en Santiago Centro. Te contactaremos para coordinar.
              </p>
            )}
            {!quotingStarken && (
              <>
                <h2 className="h4">Pago de demostración</h2>
                <p className="small">No ingreses datos bancarios. Este flujo no realiza cobros.</p>
                <label className="form-label" htmlFor="pago">
                  Resultado de la simulación
                </label>
                <select
                  id="pago"
                  className="form-select mb-4"
                  value={payment}
                  onChange={(e) => setPayment(e.target.value)}
                >
                  <option value="exitoso">Pago aprobado</option>
                  <option value="fallido">Pago rechazado</option>
                </select>
                <button className="btn btn-vesper w-100" disabled={busy}>
                  {busy
                    ? 'Procesando compra…'
                    : `Confirmar compra simulada · ${formatCLP(subtotal + envio)}`}
                </button>
              </>
            )}
          </form>
        </div>
        <aside className="col-lg-4">
          <div className="panel cart-summary">
            <h2 className="h4">Tu pedido</h2>
            {lines.map((i) => (
              <p key={i.product.id} className="d-flex justify-content-between gap-3">
                <span>
                  {i.product.nombre} × {i.cantidad}
                </span>
                <strong>{formatCLP(i.subtotal)}</strong>
              </p>
            ))}
            <hr />
            <p>Subtotal: {formatCLP(subtotal)}</p>
            {quotingStarken ? (
              <p className="small">La tarifa de Starken se muestra solo como referencia.</p>
            ) : (
              <>
                <p>Envío: {formatCLP(envio)}</p>
                <p className="price">Total: {formatCLP(subtotal + envio)}</p>
              </>
            )}
            <Link to="/carrito">Editar carrito</Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
export function Receipt({ order }) {
  return (
    <div className="panel">
      <div className="d-flex justify-content-between flex-wrap gap-2">
        <h2 className="h4">Pedido {order.id}</h2>
        <span>{new Date(order.fecha).toLocaleString('es-CL')}</span>
      </div>
      <p>
        <strong>{order.cliente.nombre}</strong> · {order.cliente.email}
      </p>
      <p>
        {order.cliente.entrega === 'retiro'
          ? 'Retiro en Santiago Centro'
          : `${order.cliente.direccion}, ${order.cliente.comuna}, ${order.cliente.region}`}
      </p>
      <div className="table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Cantidad</th>
              <th>Precio unitario</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.productId}>
                <td>{item.nombre}</td>
                <td>{item.cantidad}</td>
                <td>{formatCLP(item.precio)}</td>
                <td>{formatCLP(item.subtotal ?? item.precio * item.cantidad)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3">
        Subtotal: {formatCLP(order.subtotal)} · Envío: {formatCLP(order.envio)}
      </p>
      <p className="price">Total: {formatCLP(order.total)}</p>
      <p className="small-note mb-0">
        Comprobante académico de compra simulada. Sin validez tributaria.
      </p>
    </div>
  );
}
export function SuccessPage() {
  const { id } = useParams();
  const { getOrder, sessionLoading, sessionError, restoreSession } = useShop();
  const load = useCallback((options) => getOrder(id, options), [getOrder, id]);
  const resource = useAsyncResource(sessionLoading ? null : load);
  const order = resource.data;
  const error = sessionError || (resource.error?.status !== 404 && resource.error);
  const loading = sessionLoading || resource.loading;
  if (!order && (loading || error))
    return (
      <section className="container">
        <PageTitle title="Comprobante de compra" />
        <LoadState
          loading={loading}
          error={error}
          retry={sessionError ? restoreSession : resource.retry}
          label="Cargando comprobante…"
        />
      </section>
    );
  return (
    <section className="container">
      <PageTitle
        eyebrow="03 / LISTO"
        title={order ? 'Tu compra fue exitosa' : 'Pedido no encontrado'}
      >
        {order
          ? 'Tu selección ya tiene una nueva historia.'
          : 'El comprobante no existe o no tienes acceso a él.'}
      </PageTitle>
      {order && <Receipt order={order} />}
      <Link className="btn btn-vesper mt-4" to="/productos">
        Volver al catálogo
      </Link>
      {order && (
        <button className="btn btn-outline-dark mt-4 ms-2" onClick={() => window.print()}>
          Imprimir resumen
        </button>
      )}
    </section>
  );
}
export function PaymentErrorPage() {
  return (
    <section className="container">
      <PageTitle eyebrow="PAGO NO COMPLETADO" title="No se pudo realizar el pago">
        La simulación fue rechazada. Tus productos siguen en el carrito. Puedes revisar los datos y
        volver a intentar.
      </PageTitle>
      <Link className="btn btn-vesper" to="/checkout" state={{ retry: true }}>
        Reintentar pago
      </Link>
      <Link className="btn btn-outline-dark ms-2" to="/carrito">
        Revisar carrito
      </Link>
    </section>
  );
}
