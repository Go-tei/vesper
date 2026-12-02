import { useEffect, useId, useRef, useState } from 'react';
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { adminService } from '../services/adminService';
import { contactService } from '../services/contactService';
import { formatCLP } from '../services/store';
import { validPassword, validPhone } from '../services/validation';

const sameId = (first, second) => String(first) === String(second);
const dateLabel = (value) =>
  new Date(value).toLocaleString('es-CL', { timeZone: 'America/Santiago' });
const productDefaults = {
  name: '',
  categoryId: '',
  price: '',
  stock: '',
  discount: '0',
  description: '',
  imageUrl: 'assets/img/sopranos-hoodie-real.png',
};
const userDefaults = {
  name: '',
  email: '',
  password: '',
  currentPassword: '',
  role: 'CUSTOMER',
  active: true,
  phone: '',
  street: '',
  number: '',
  apartment: '',
  commune: '',
  region: '',
  postalCode: '',
};
const orderStatuses = {
  CONFIRMED: 'Confirmado',
  PROCESSING: 'En preparación',
  READY: 'Listo para retiro',
  SHIPPED: 'En despacho',
  DELIVERED: 'Entregado',
};
const contactStatuses = {
  NEW: 'Nueva',
  IN_PROGRESS: 'En revisión',
  RESOLVED: 'Resuelta',
};

async function loadProduct(id) {
  const [product, categories] = await Promise.all([
    id ? adminService.product(id) : null,
    adminService.categories(),
  ]);
  return { product, categories };
}

async function loadCategories() {
  const [categories, products] = await Promise.all([
    adminService.categories(),
    adminService.products(),
  ]);
  return { categories, products };
}

async function loadUsers() {
  const [users, orders] = await Promise.all([adminService.users(), adminService.orders()]);
  return { users, orders };
}

async function loadUser(id) {
  if (!id) return { user: null, orders: [] };
  const [user, orders] = await Promise.all([adminService.user(id), adminService.orders()]);
  return { user, orders: orders.filter((order) => sameId(order.userId, id)) };
}

async function loadReports() {
  const [sales, stock] = await Promise.all([adminService.sales(), adminService.stock()]);
  return { sales, stock };
}

function useRemote(load, id) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const reload = () => setAttempt((previous) => previous + 1);

  useEffect(() => {
    let active = true;
    async function read() {
      try {
        const data = await load(id);
        if (active) setResult({ id, attempt, data });
      } catch (error) {
        if (active) setResult({ id, attempt, error });
      }
    }
    read();
    return () => {
      active = false;
    };
  }, [load, id, attempt]);

  if (!result || result.id !== id || result.attempt !== attempt)
    return { pending: true, reload, data: result?.id === id ? result?.data : undefined };
  return { ...result, reload, pending: false };
}

function RemoteNotice({ pending, error, reload, missing }) {
  if (pending) return <p role="status">Cargando…</p>;
  if (!error) return null;
  if (error.status === 404 && missing) return <NotFound>{missing}</NotFound>;
  return (
    <div className="alert alert-danger" role="alert">
      <p className="mb-2">{error.message || 'No se pudieron cargar los datos.'}</p>
      <button type="button" className="btn btn-sm btn-outline-danger" onClick={reload}>
        Reintentar
      </button>
    </div>
  );
}

function userValues(user) {
  if (!user) return userDefaults;
  return { ...userDefaults, ...user, ...user.address, id: user.id, password: '' };
}

function userInput(values) {
  const {
    name,
    email,
    password,
    phone,
    role,
    active,
    street,
    number,
    apartment,
    commune,
    region,
    postalCode,
  } = values;
  const address = { street, number, apartment, commune, region, postalCode };
  return {
    name: name.trim(),
    email: email.trim(),
    password: password || undefined,
    phone: phone?.trim() || null,
    role,
    active,
    address: Object.values(address).some((value) => value?.trim())
      ? Object.fromEntries(
          Object.entries(address).map(([key, value]) => [key, value?.trim() || null]),
        )
      : null,
  };
}

function validateUser(data, { creating, currentEmail, currentPassword } = {}) {
  if (data.name.length < 3 || data.name.length > 120)
    throw new Error('Escribe un nombre completo de 3 a 120 caracteres.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.email.length > 254)
    throw new Error('Escribe un correo válido, por ejemplo nombre@dominio.cl.');
  if ((creating || data.password) && (!data.password || !validPassword(data.password)))
    throw new Error('La contraseña debe tener al menos 8 caracteres y ocupar hasta 72 bytes.');
  if (data.phone && !validPhone(data.phone))
    throw new Error('Ingresa un teléfono válido, por ejemplo +56 9 1234 5678.');
  if (data.address && (!data.address.street || !data.address.commune || !data.address.region))
    throw new Error('Completa la dirección, la comuna y la región, o deja la dirección vacía.');
  if (
    currentEmail &&
    (data.email.toLowerCase() !== currentEmail.toLowerCase() || data.password) &&
    !currentPassword
  )
    throw new Error('Ingresa tu contraseña actual para cambiar el correo o la contraseña.');
}

function Field({ label, value, onChange, as = 'input', children, ...props }) {
  const id = useId();
  const Control = as;
  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      <Control
        id={id}
        className={as === 'select' ? 'form-select' : 'form-control'}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      >
        {children}
      </Control>
    </div>
  );
}

function Feedback({ error, message }) {
  return (
    <>
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}
    </>
  );
}

function PageTitle({ title, children }) {
  return (
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <h2 className="h3 fw-bold mb-0">{title}</h2>
      {children}
    </div>
  );
}

function NotFound({ children = 'El registro solicitado no existe.' }) {
  return (
    <div className="empty-state">
      <p>{children}</p>
      <Link to="/admin" className="btn btn-outline-vesper">
        Volver al panel
      </Link>
    </div>
  );
}

function useFeedback() {
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);

  async function run(action, success) {
    if (saving.current) return false;
    saving.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      if (success) setMessage(success);
      return true;
    } catch (problem) {
      const fieldErrors = Object.values(problem.details?.fieldErrors ?? {});
      setError(
        fieldErrors.join(' ') ||
          problem.message ||
          'No se pudo guardar el cambio. Inténtalo nuevamente.',
      );
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return { error, message, run, busy };
}

function Stat({ label, value }) {
  return (
    <div className="col-6 col-xl-3">
      <div className="panel h-100">
        <p className="eyebrow">{label}</p>
        <p className="h3 fw-bold mb-0">{value}</p>
      </div>
    </div>
  );
}

function Dashboard() {
  const summaryRequest = useRemote(adminService.dashboard);
  const contactRequest = useRemote(contactService.list);
  const summary = summaryRequest.data;
  return (
    <>
      <PageTitle title="Resumen de la tienda" />
      <RemoteNotice {...summaryRequest} />
      {summary && (
        <>
          <div className="row g-3 mb-4">
            <Stat label="Productos" value={summary.productCount} />
            <Stat label="Usuarios" value={summary.userCount} />
            <Stat label="Pedidos" value={summary.orderCount} />
            <Stat label="Ventas simuladas" value={formatCLP(summary.totalSales)} />
          </div>
          <section className="panel mb-4" aria-labelledby="recent-orders-title">
            <h3 id="recent-orders-title" className="h5">
              Últimos pedidos
            </h3>
            <OrderTable orders={summary.recentOrders} />
          </section>
        </>
      )}
      <section className="panel" aria-labelledby="contact-messages-title">
        <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
          <h3 id="contact-messages-title" className="h5 mb-0">
            Consultas de contacto
          </h3>
          <Link to="/admin/contacto">Ver consultas</Link>
        </div>
        <RemoteNotice {...contactRequest} />
        {contactRequest.data && (
          <MessageList messages={contactRequest.data.slice(0, 5)} heading="h4" />
        )}
      </section>
    </>
  );
}

function ProductList() {
  const { refreshCatalog } = useShop();
  const remote = useRemote(adminService.products);
  const [query, setQuery] = useState('');
  const feedback = useFeedback();
  const filtered = (remote.data ?? []).filter((product) =>
    `${product.name} ${product.category}`
      .toLocaleLowerCase('es')
      .includes(query.trim().toLocaleLowerCase('es')),
  );
  async function remove(product) {
    if (!window.confirm(`¿Eliminar ${product.name}? Ya no estará disponible para compra.`)) return;
    if (await feedback.run(() => adminService.deleteProduct(product.id), 'Producto eliminado.')) {
      remote.reload();
      void refreshCatalog({ force: true });
    }
  }
  return (
    <>
      <PageTitle title="Productos">
        <Link className="btn btn-vesper" to="/admin/productos/nuevo">
          Nuevo producto
        </Link>
      </PageTitle>
      <Feedback {...feedback} />
      <RemoteNotice {...remote} />
      <Field
        label="Buscar producto"
        type="search"
        value={query}
        onChange={setQuery}
        placeholder="Nombre o categoría"
      />
      {remote.data &&
        (filtered.length === 0 ? (
          <div className="empty-state">No hay productos que coincidan con tu búsqueda.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-striped align-middle">
              <caption className="px-3">{filtered.length} productos</caption>
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col">Categoría</th>
                  <th scope="col">Precio final</th>
                  <th scope="col">Stock</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <Link to={`/productos/${product.id}`} className="fw-bold">
                        {product.name}
                      </Link>
                    </td>
                    <td>{product.category}</td>
                    <td>
                      {formatCLP(product.effectivePrice)}
                      {product.discount > 0 && (
                        <small className="d-block">−{product.discount}%</small>
                      )}
                    </td>
                    <td>
                      <span className={product.stock <= 5 ? 'badge text-bg-danger' : ''}>
                        {product.stock}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-2">
                        <Link
                          className="btn btn-sm btn-outline-dark"
                          to={`/admin/productos/${product.id}`}
                        >
                          Editar<span className="visually-hidden"> {product.name}</span>
                        </Link>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          type="button"
                          onClick={() => remove(product)}
                          disabled={feedback.busy || remote.pending}
                        >
                          Eliminar<span className="visually-hidden"> {product.name}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
    </>
  );
}

function ProductForm() {
  const { id } = useParams();
  const remote = useRemote(loadProduct, id);
  if (!remote.data) return <RemoteNotice {...remote} missing="El producto solicitado no existe." />;
  return <ProductEditor key={id ?? 'new'} id={id} {...remote.data} />;
}

function ProductEditor({ id, product, categories }) {
  const { refreshCatalog } = useShop();
  const [values, setValues] = useState(
    () => product ?? { ...productDefaults, categoryId: categories[0]?.id ?? '' },
  );
  const feedback = useFeedback();
  const navigate = useNavigate();
  const change = (key) => (value) => setValues((previous) => ({ ...previous, [key]: value }));

  async function save(event) {
    event.preventDefault();
    const success = await feedback.run(() => {
      const data = {
        name: values.name.trim(),
        categoryId: Number(values.categoryId),
        price: Number(values.price),
        stock: Number(values.stock),
        discount: Number(values.discount),
        description: values.description.trim(),
        imageUrl: values.imageUrl.trim(),
      };
      if (data.name.length < 3 || data.name.length > 120)
        throw new Error('Escribe un nombre de producto de 3 a 120 caracteres.');
      if (!categories.some((category) => sameId(category.id, data.categoryId)))
        throw new Error('Selecciona una categoría existente.');
      if (!Number.isInteger(data.price) || data.price < 1 || data.price > 10000000)
        throw new Error('Ingresa un precio entero entre $1 y $10.000.000.');
      if (
        values.stock === '' ||
        !Number.isInteger(data.stock) ||
        data.stock < 0 ||
        data.stock > 100000
      )
        throw new Error('Ingresa un stock entero entre 0 y 100.000.');
      if (
        values.discount === '' ||
        !Number.isInteger(data.discount) ||
        data.discount < 0 ||
        data.discount > 90
      )
        throw new Error('Ingresa un descuento entero entre 0 y 90 %. Escribe 0 si no aplica.');
      if (data.description.length < 10 || data.description.length > 1000)
        throw new Error('Escribe una descripción de 10 a 1000 caracteres.');
      if (
        data.imageUrl.length > 1000 ||
        !/^(assets\/img\/[A-Za-z0-9_][A-Za-z0-9_.-]*|https:\/\/[^\s]+)$/.test(data.imageUrl)
      )
        throw new Error('Usa una ruta de assets/img/ o una URL HTTPS válida.');
      return adminService.saveProduct(id, data);
    });
    if (success) {
      void refreshCatalog({ force: true });
      navigate('/admin/productos');
    }
  }

  return (
    <>
      <PageTitle title={id ? 'Editar producto' : 'Nuevo producto'}>
        <Link to="/admin/productos">Volver al listado</Link>
      </PageTitle>
      <Feedback {...feedback} />
      {categories.length === 0 && (
        <p className="alert alert-warning">
          Crea una <Link to="/admin/categorias">categoría</Link> antes de guardar productos.
        </p>
      )}
      <form className="panel" onSubmit={save} noValidate aria-busy={feedback.busy}>
        <fieldset disabled={feedback.busy}>
          <div className="row">
            <div className="col-md-8">
              <Field
                label="Nombre del producto"
                value={values.name}
                onChange={change('name')}
                minLength={3}
                maxLength={120}
                required
              />
            </div>
            <div className="col-md-4">
              <Field
                label="Categoría"
                as="select"
                value={values.categoryId}
                onChange={change('categoryId')}
                required
              >
                <option value="" disabled>
                  Selecciona una categoría
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Field>
            </div>
            <div className="col-md-4">
              <Field
                label="Precio en pesos chilenos"
                type="number"
                min="1"
                max="10000000"
                step="1"
                value={values.price}
                onChange={change('price')}
                required
              />
            </div>
            <div className="col-md-4">
              <Field
                label="Stock disponible"
                type="number"
                min="0"
                max="100000"
                step="1"
                value={values.stock}
                onChange={change('stock')}
                required
              />
            </div>
            <div className="col-md-4">
              <Field
                label="Descuento (%)"
                type="number"
                min="0"
                max="90"
                step="1"
                value={values.discount}
                onChange={change('discount')}
                required
              />
            </div>
            <div className="col-12">
              <Field
                label="Descripción"
                as="textarea"
                rows="4"
                minLength={10}
                maxLength={1000}
                value={values.description}
                onChange={change('description')}
                required
              />
            </div>
            <div className="col-12">
              <Field
                label="Ruta o URL de imagen"
                value={values.imageUrl}
                onChange={change('imageUrl')}
                required
              />
              <p className="form-text">Ejemplo: assets/img/sopranos-hoodie-real.png</p>
            </div>
          </div>
          <div className="d-flex gap-2">
            <button
              type="submit"
              className="btn btn-vesper"
              disabled={!categories.length || feedback.busy}
            >
              {feedback.busy ? 'Guardando…' : 'Guardar producto'}
            </button>
            <Link className="btn btn-outline-secondary" to="/admin/productos">
              Cancelar
            </Link>
          </div>
        </fieldset>
      </form>
    </>
  );
}

function Categories() {
  const { refreshCatalog } = useShop();
  const remote = useRemote(loadCategories);
  const { categories = [], products = [] } = remote.data ?? {};
  const [current, setCurrent] = useState(null);
  const [name, setName] = useState('');
  const feedback = useFeedback();
  const cancel = () => {
    setCurrent(null);
    setName('');
  };
  async function save(event) {
    event.preventDefault();
    if (
      await feedback.run(() => {
        const trimmedName = name.trim();
        if (trimmedName.length < 3 || trimmedName.length > 60)
          throw new Error('Escribe un nombre de categoría de 3 a 60 caracteres.');
        return adminService.saveCategory(current?.id, {
          name: trimmedName,
          description: current?.description ?? '',
        });
      }, 'Categoría guardada.')
    ) {
      cancel();
      remote.reload();
      void refreshCatalog({ force: true });
    }
  }

  async function remove(category) {
    if (
      !window.confirm(
        `¿Eliminar la categoría ${category.name}? Solo se puede eliminar si no tiene productos.`,
      )
    )
      return;
    if (
      await feedback.run(() => adminService.deleteCategory(category.id), 'Categoría eliminada.')
    ) {
      if (sameId(current?.id, category.id)) cancel();
      remote.reload();
      void refreshCatalog({ force: true });
    }
  }

  return (
    <>
      <PageTitle title="Categorías" />
      <Feedback {...feedback} />
      <RemoteNotice {...remote} />
      {remote.data && (
        <div className="row g-4">
          <div className="col-lg-5">
            <form className="panel" onSubmit={save} noValidate aria-busy={feedback.busy}>
              <h3 className="h5">{current ? 'Editar categoría' : 'Nueva categoría'}</h3>
              <Field
                label="Nombre de categoría"
                minLength={3}
                maxLength={60}
                value={name}
                onChange={setName}
                required
                disabled={feedback.busy}
              />
              <div className="d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-vesper"
                  disabled={feedback.busy || remote.pending}
                >
                  {feedback.busy ? 'Guardando…' : 'Guardar categoría'}
                </button>
                {current && (
                  <button className="btn btn-outline-secondary" type="button" onClick={cancel}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </div>
          <div className="col-lg-7">
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th scope="col">Categoría</th>
                    <th scope="col">Productos</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <td>{category.name}</td>
                      <td>
                        {
                          products.filter((product) => sameId(product.categoryId, category.id))
                            .length
                        }
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <button
                            className="btn btn-sm btn-outline-dark"
                            disabled={feedback.busy || remote.pending}
                            onClick={() => {
                              setCurrent(category);
                              setName(category.name);
                            }}
                          >
                            Editar<span className="visually-hidden"> {category.name}</span>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            disabled={feedback.busy || remote.pending}
                            onClick={() => remove(category)}
                          >
                            Eliminar<span className="visually-hidden"> {category.name}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!categories.length && <p className="empty-state">Todavía no hay categorías.</p>}
          </div>
        </div>
      )}
    </>
  );
}

function UserList() {
  const { session } = useShop();
  const remote = useRemote(loadUsers);
  const { users = [], orders = [] } = remote.data ?? {};
  const [query, setQuery] = useState('');
  const feedback = useFeedback();
  const filtered = users.filter((user) =>
    `${user.name} ${user.email}`
      .toLocaleLowerCase('es')
      .includes(query.trim().toLocaleLowerCase('es')),
  );
  async function remove(user) {
    if (
      !window.confirm(
        `¿Desactivar a ${user.name}? Los pedidos conservarán su información de compra.`,
      )
    )
      return;
    if (await feedback.run(() => adminService.deleteUser(user.id), 'Usuario desactivado.'))
      remote.reload();
  }
  return (
    <>
      <PageTitle title="Usuarios">
        <Link className="btn btn-vesper" to="/admin/usuarios/nuevo">
          Nuevo usuario
        </Link>
      </PageTitle>
      <Feedback {...feedback} />
      <RemoteNotice {...remote} />
      <Field
        label="Buscar usuario"
        type="search"
        value={query}
        onChange={setQuery}
        placeholder="Nombre o correo"
      />
      {remote.data &&
        (filtered.length === 0 ? (
          <p className="empty-state">No hay usuarios que coincidan con tu búsqueda.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-striped align-middle">
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Rol</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Pedidos</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td className="text-break">{user.email}</td>
                    <td>{user.role === 'ADMIN' ? 'Administrador' : 'Cliente'}</td>
                    <td>{user.active ? 'Activo' : 'Inactivo'}</td>
                    <td>
                      {
                        orders.filter(
                          (order) => order.userId != null && sameId(order.userId, user.id),
                        ).length
                      }
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-2">
                        <Link
                          className="btn btn-sm btn-outline-dark"
                          to={`/admin/usuarios/${user.id}`}
                        >
                          Ver / editar<span className="visually-hidden"> {user.name}</span>
                        </Link>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => remove(user)}
                          disabled={
                            feedback.busy ||
                            remote.pending ||
                            !user.active ||
                            sameId(user.id, session.id)
                          }
                        >
                          Desactivar<span className="visually-hidden"> {user.name}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
    </>
  );
}

function UserFields({ values, change, profile = false }) {
  return (
    <div className="row">
      <div className="col-md-6">
        <Field
          label="Nombre completo"
          value={values.name}
          onChange={change('name')}
          minLength={3}
          maxLength={120}
          autoComplete="name"
          required
        />
      </div>
      <div className="col-md-6">
        <Field
          label="Correo electrónico"
          value={values.email}
          onChange={change('email')}
          type="email"
          autoComplete="email"
          maxLength={254}
          required
        />
      </div>
      <div className="col-md-6">
        <Field
          label={values.id ? 'Nueva contraseña (opcional)' : 'Contraseña'}
          value={values.password}
          onChange={change('password')}
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required={!values.id}
        />
      </div>
      {profile && (
        <div className="col-md-6">
          <Field
            label="Contraseña actual"
            value={values.currentPassword}
            onChange={change('currentPassword')}
            type="password"
            autoComplete="current-password"
          />
          <p className="form-text">Requerida para cambiar el correo o la contraseña.</p>
        </div>
      )}
      {!profile && (
        <>
          <div className="col-md-3">
            <Field label="Rol" as="select" value={values.role} onChange={change('role')} required>
              <option value="CUSTOMER">Cliente</option>
              <option value="ADMIN">Administrador</option>
            </Field>
          </div>
          <div className="col-md-3">
            <Field
              label="Estado"
              as="select"
              value={String(values.active)}
              onChange={(value) => change('active')(value === 'true')}
            >
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </Field>
          </div>
        </>
      )}
      <div className="col-md-6">
        <Field
          label="Teléfono"
          value={values.phone}
          onChange={change('phone')}
          type="tel"
          autoComplete="tel"
          maxLength={30}
        />
      </div>
      <div className="col-md-6">
        <Field
          label="Dirección"
          value={values.street}
          onChange={change('street')}
          autoComplete="address-line1"
          maxLength={180}
        />
      </div>
      <div className="col-md-3">
        <Field label="Número" value={values.number} onChange={change('number')} maxLength={20} />
      </div>
      <div className="col-md-3">
        <Field
          label="Departamento"
          value={values.apartment}
          onChange={change('apartment')}
          autoComplete="address-line2"
          maxLength={30}
        />
      </div>
      <div className="col-md-6">
        <Field
          label="Código postal"
          value={values.postalCode}
          onChange={change('postalCode')}
          autoComplete="postal-code"
          maxLength={20}
        />
      </div>
      <div className="col-md-6">
        <Field
          label="Comuna"
          value={values.commune}
          onChange={change('commune')}
          autoComplete="address-level2"
          maxLength={100}
        />
      </div>
      <div className="col-md-6">
        <Field
          label="Región"
          value={values.region}
          onChange={change('region')}
          autoComplete="address-level1"
          maxLength={100}
        />
      </div>
    </div>
  );
}

function UserForm() {
  const { id } = useParams();
  const remote = useRemote(loadUser, id);
  if (!remote.data) return <RemoteNotice {...remote} missing="El usuario solicitado no existe." />;
  return <UserEditor key={id ?? 'new'} id={id} {...remote.data} />;
}

function UserEditor({ id, user, orders }) {
  const { session } = useShop();
  const [values, setValues] = useState(() => userValues(user));
  const feedback = useFeedback();
  const navigate = useNavigate();
  const ownAccount = id && sameId(id, session.id);
  const change = (key) => (value) => setValues((previous) => ({ ...previous, [key]: value }));

  async function save(event) {
    event.preventDefault();
    if (
      await feedback.run(() => {
        const data = userInput(values);
        validateUser(data, { creating: !id });
        return adminService.saveUser(id, data);
      })
    )
      navigate('/admin/usuarios');
  }

  return (
    <>
      <PageTitle title={id ? 'Editar usuario' : 'Nuevo usuario'}>
        <Link to="/admin/usuarios">Volver al listado</Link>
      </PageTitle>
      {ownAccount ? (
        <p className="panel">
          Puedes editar tu cuenta en <Link to="/admin/perfil">Mi perfil</Link>.
        </p>
      ) : (
        <>
          <Feedback {...feedback} />
          <form className="panel mb-4" onSubmit={save} noValidate aria-busy={feedback.busy}>
            <fieldset disabled={feedback.busy}>
              <UserFields values={values} change={change} />
              <div className="d-flex gap-2">
                <button className="btn btn-vesper" type="submit">
                  {feedback.busy ? 'Guardando…' : 'Guardar usuario'}
                </button>
                <Link className="btn btn-outline-secondary" to="/admin/usuarios">
                  Cancelar
                </Link>
              </div>
            </fieldset>
          </form>
        </>
      )}
      {id && (
        <section className="panel" aria-labelledby="user-orders-title">
          <h3 className="h5" id="user-orders-title">
            Historial de compras
          </h3>
          <OrderTable orders={orders} />
        </section>
      )}
    </>
  );
}

function OrderTable({ orders }) {
  if (!orders.length) return <p className="mb-0">Todavía no hay pedidos.</p>;
  return (
    <div className="table-responsive">
      <table className="table align-middle">
        <thead>
          <tr>
            <th scope="col">Pedido</th>
            <th scope="col">Fecha</th>
            <th scope="col">Cliente</th>
            <th scope="col">Total</th>
            <th scope="col">Estado</th>
            <th scope="col">Detalle</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td className="text-break">{order.id}</td>
              <td>{dateLabel(order.createdAt)}</td>
              <td>{order.customer.name}</td>
              <td>{formatCLP(order.total)}</td>
              <td>{orderStatuses[order.status] ?? order.status}</td>
              <td>
                <Link className="btn btn-sm btn-outline-dark" to={`/admin/ordenes/${order.id}`}>
                  Ver comprobante<span className="visually-hidden"> {order.id}</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Orders() {
  const remote = useRemote(adminService.orders);
  return (
    <>
      <PageTitle title="Pedidos y comprobantes" />
      <p>Pedidos aprobados mediante el pago simulado de la tienda.</p>
      <RemoteNotice {...remote} />
      {remote.data && <OrderTable orders={remote.data} />}
    </>
  );
}

function nextOrderStatus(order) {
  switch (order.status) {
    case 'CONFIRMED':
      return 'PROCESSING';
    case 'PROCESSING':
      return order.customer.deliveryMethod === 'PICKUP' ? 'READY' : 'SHIPPED';
    case 'READY':
    case 'SHIPPED':
      return 'DELIVERED';
    default:
      return null;
  }
}

function Receipt() {
  const { id } = useParams();
  const remote = useRemote(adminService.order, id);
  const feedback = useFeedback();
  const order = remote.data;
  if (!order) return <RemoteNotice {...remote} missing="El pedido solicitado no existe." />;
  const next = nextOrderStatus(order);

  async function updateStatus() {
    if (
      await feedback.run(
        () => adminService.updateOrderStatus(order.id, next),
        'Estado del pedido actualizado.',
      )
    )
      remote.reload();
  }

  return (
    <>
      <PageTitle title="Comprobante de compra">
        <Link to="/admin/ordenes">Volver a pedidos</Link>
      </PageTitle>
      <Feedback {...feedback} />
      <RemoteNotice {...remote} />
      <article className="panel">
        <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
          <div>
            <p className="eyebrow">VESPER夜</p>
            <h3 className="h5 text-break">Pedido {order.id}</h3>
            <p>{dateLabel(order.createdAt)}</p>
          </div>
          <span className="badge text-bg-success align-self-start">Pago simulado aprobado</span>
        </div>
        <div className="d-flex align-items-center flex-wrap gap-3 mb-4">
          <span>
            Estado del pedido <strong>{orderStatuses[order.status] ?? order.status}</strong>
          </span>
          {next && (
            <button
              type="button"
              className="btn btn-sm btn-vesper"
              onClick={updateStatus}
              disabled={feedback.busy || remote.pending}
            >
              {feedback.busy ? 'Actualizando…' : `Cambiar a «${orderStatuses[next]}»`}
            </button>
          )}
        </div>
        <div className="row mb-4">
          <div className="col-md-6">
            <h4 className="h6">Cliente</h4>
            <p className="mb-1">{order.customer.name}</p>
            <p className="mb-1 text-break">{order.customer.email}</p>
            <p>{order.customer.phone}</p>
          </div>
          <div className="col-md-6">
            <h4 className="h6">Entrega</h4>
            {order.customer.deliveryMethod === 'PICKUP' ? (
              <p>Retiro en tienda · Santiago</p>
            ) : (
              <p>
                {order.customer.address}
                <br />
                {order.customer.commune}, {order.customer.region}
              </p>
            )}
          </div>
        </div>
        <div className="table-responsive mb-3">
          <table className="table align-middle">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Precio unitario</th>
                <th scope="col">Cantidad</th>
                <th scope="col">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.productId}>
                  <td>{item.productName}</td>
                  <td>{formatCLP(item.unitPrice)}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCLP(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="row ms-auto mb-0" style={{ maxWidth: 370 }}>
          <dt className="col-6">Productos</dt>
          <dd className="col-6 text-end">{formatCLP(order.subtotal)}</dd>
          <dt className="col-6">Envío</dt>
          <dd className="col-6 text-end">{formatCLP(order.shippingCost)}</dd>
          <dt className="col-6 fs-5">Total</dt>
          <dd className="col-6 text-end fs-5 fw-bold">{formatCLP(order.total)}</dd>
        </dl>
        <p className="small text-secondary mt-3 mb-0">
          Comprobante académico de una compra simulada. No constituye una boleta tributaria.
        </p>
      </article>
    </>
  );
}

function Reports() {
  const remote = useRemote(loadReports);
  const { sales, stock } = remote.data ?? {};
  return (
    <>
      <PageTitle title="Reportes" />
      <RemoteNotice {...remote} />
      {sales && (
        <div className="row g-3 mb-4">
          <Stat label="Ventas con envío" value={formatCLP(sales.totalSales)} />
          <Stat label="Pedidos" value={sales.orderCount} />
          <Stat label="Unidades vendidas" value={sales.unitsSold} />
          <Stat label="Stock crítico" value={stock.criticalProducts.length} />
        </div>
      )}
      {stock && (
        <section className="panel mb-4" aria-labelledby="critical-stock-title">
          <h3 className="h5" id="critical-stock-title">
            Productos con stock crítico
          </h3>
          <p className="small">Productos con cinco unidades o menos, incluidos los agotados.</p>
          {!stock.criticalProducts.length ? (
            <p className="mb-0">No hay productos con stock crítico.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col">Stock</th>
                    <th scope="col">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {stock.criticalProducts.map((product) => (
                    <tr key={product.id}>
                      <td>{product.name}</td>
                      <td>{product.stock}</td>
                      <td>
                        <Link to={`/admin/productos/${product.id}`}>Actualizar stock</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      {sales && (
        <section className="panel mb-4" aria-labelledby="sales-report-title">
          <h3 className="h5" id="sales-report-title">
            Ventas por producto
          </h3>
          {!sales.topProducts.length ? (
            <p className="mb-0">Los resultados aparecerán al completar la primera compra.</p>
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col">Unidades</th>
                    <th scope="col">Venta sin envío</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.topProducts.map((item) => (
                    <tr key={item.productId}>
                      <td>{item.productName}</td>
                      <td>{item.unitsSold}</td>
                      <td>{formatCLP(item.totalSales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      {stock && (
        <section className="panel" aria-labelledby="inventory-report-title">
          <h3 className="h5" id="inventory-report-title">
            Inventario por categoría
          </h3>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Categoría</th>
                  <th scope="col">Productos</th>
                  <th scope="col">Unidades disponibles</th>
                </tr>
              </thead>
              <tbody>
                {stock.categories.map((category) => (
                  <tr key={category.categoryId}>
                    <td>{category.categoryName}</td>
                    <td>{category.productCount}</td>
                    <td>{category.unitsInStock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

function MessageList({ messages, renderActions, heading: Heading = 'h3' }) {
  if (!messages.length) return <p className="mb-0">Todavía no hay consultas.</p>;
  return (
    <div className="vstack gap-3">
      {messages.map((message) => (
        <article className="border-top pt-3" key={message.id}>
          <Heading className="h6">
            {message.subject} · {message.name}
          </Heading>
          <p className="small mb-1 text-break">
            {message.email} · {dateLabel(message.createdAt)}
          </p>
          <p className="small mb-1">
            Estado <strong>{contactStatuses[message.status]}</strong>
          </p>
          <p className="mb-2 text-break">{message.message}</p>
          {renderActions?.(message)}
        </article>
      ))}
    </div>
  );
}

function ContactManagement() {
  const remote = useRemote(contactService.list);
  const feedback = useFeedback();

  async function changeStatus(event, message) {
    event.preventDefault();
    const { value } = event.currentTarget.elements.status;
    if (value === message.status) return;
    if (
      await feedback.run(
        () => contactService.updateStatus(message.id, value),
        'Estado de la consulta actualizado.',
      )
    )
      remote.reload();
  }

  return (
    <>
      <PageTitle title="Consultas de contacto" />
      <Feedback {...feedback} />
      <RemoteNotice {...remote} />
      {remote.data && (
        <section className="panel" aria-label="Consultas recibidas">
          <MessageList
            messages={remote.data}
            renderActions={(message) => (
              <form
                className="d-flex flex-wrap align-items-center gap-2"
                onSubmit={(event) => changeStatus(event, message)}
              >
                <label className="visually-hidden" htmlFor={`message-status-${message.id}`}>
                  Estado de la consulta de {message.name}
                </label>
                <select
                  key={message.status}
                  id={`message-status-${message.id}`}
                  defaultValue={message.status}
                  name="status"
                  className="form-select form-select-sm w-auto"
                  disabled={feedback.busy || remote.pending}
                >
                  {Object.entries(contactStatuses).map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="btn btn-sm btn-outline-dark"
                  disabled={feedback.busy || remote.pending}
                >
                  {feedback.busy ? 'Guardando…' : 'Guardar estado'}
                </button>
              </form>
            )}
          />
        </section>
      )}
    </>
  );
}

function Profile() {
  const { session, saveProfile } = useShop();
  const [values, setValues] = useState(() => ({
    ...userDefaults,
    id: session.id,
    name: session.nombre,
    email: session.email,
    phone: session.telefono,
    street: session.direccion,
    number: session.numero,
    apartment: session.departamento,
    commune: session.comuna,
    region: session.region,
    postalCode: session.codigoPostal,
  }));
  const feedback = useFeedback();
  const change = (key) => (value) => setValues((previous) => ({ ...previous, [key]: value }));

  async function save(event) {
    event.preventDefault();
    const success = await feedback.run(() => {
      const data = userInput(values);
      validateUser(data, { currentEmail: session.email, currentPassword: values.currentPassword });
      return saveProfile({
        nombre: data.name,
        email: data.email,
        telefono: data.phone ?? '',
        direccion: data.address?.street ?? '',
        numero: data.address?.number ?? '',
        departamento: data.address?.apartment ?? '',
        comuna: data.address?.commune ?? '',
        region: data.address?.region ?? '',
        codigoPostal: data.address?.postalCode ?? '',
        currentPassword: values.currentPassword,
        password: data.password,
      });
    }, 'Perfil actualizado.');
    if (success) setValues((previous) => ({ ...previous, password: '', currentPassword: '' }));
  }

  return (
    <>
      <PageTitle title="Mi perfil" />
      <Feedback {...feedback} />
      <form className="panel" onSubmit={save} noValidate aria-busy={feedback.busy}>
        <fieldset disabled={feedback.busy}>
          <UserFields profile values={values} change={change} />
          <button type="submit" className="btn btn-vesper">
            {feedback.busy ? 'Guardando…' : 'Guardar perfil'}
          </button>
        </fieldset>
      </form>
    </>
  );
}

export default function AdminPages() {
  const { session, sessionLoading, sessionError, restoreSession } = useShop();
  const location = useLocation();
  if (sessionLoading)
    return (
      <div className="container">
        <p role="status">Cargando sesión…</p>
      </div>
    );
  if (!session && sessionError)
    return (
      <div className="container section-pad">
        <Feedback error={sessionError} />
        <button type="button" className="btn btn-vesper" onClick={restoreSession}>
          Reintentar
        </button>
      </div>
    );
  if (!session) return <Navigate to="/login" state={{ from: location }} replace />;
  if (session.role !== 'admin')
    return (
      <div className="container section-pad">
        <h1 className="h2">Acceso reservado a administradores</h1>
        <p>Tu cuenta no tiene permisos para administrar la tienda.</p>
        <Link to="/" className="btn btn-vesper">
          Volver al catálogo
        </Link>
      </div>
    );
  const links = [
    ['', 'Resumen'],
    ['productos', 'Productos'],
    ['categorias', 'Categorías'],
    ['usuarios', 'Usuarios'],
    ['ordenes', 'Pedidos'],
    ['reportes', 'Reportes'],
    ['contacto', 'Contacto'],
    ['perfil', 'Mi perfil'],
  ];
  return (
    <div className="container">
      <header className="page-title">
        <p className="eyebrow">ADMINISTRACIÓN</p>
        <h1>Panel Vesper</h1>
        <p>Gestiona el catálogo, los clientes y los pedidos de tu tienda.</p>
      </header>
      <div className="row g-4">
        <aside className="col-lg-3">
          <nav className="panel p-2 nav flex-row flex-lg-column gap-1" aria-label="Administración">
            {links.map(([path, label]) => (
              <NavLink
                key={path}
                to={`/admin${path ? `/${path}` : ''}`}
                end={!path}
                className={({ isActive }) =>
                  `btn text-start ${isActive ? 'btn-vesper' : 'btn-light'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <section className="col-lg-9" aria-label="Contenido administrativo">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="productos" element={<ProductList />} />
            <Route path="productos/nuevo" element={<ProductForm key="new-product" />} />
            <Route path="productos/:id" element={<ProductForm />} />
            <Route path="categorias" element={<Categories />} />
            <Route path="usuarios" element={<UserList />} />
            <Route path="usuarios/nuevo" element={<UserForm key="new-user" />} />
            <Route path="usuarios/:id" element={<UserForm />} />
            <Route path="ordenes" element={<Orders />} />
            <Route path="ordenes/:id" element={<Receipt />} />
            <Route path="reportes" element={<Reports />} />
            <Route path="contacto" element={<ContactManagement />} />
            <Route path="perfil" element={<Profile />} />
            <Route path="*" element={<NotFound>Esta sección no existe.</NotFound>} />
          </Routes>
        </section>
      </div>
    </div>
  );
}
