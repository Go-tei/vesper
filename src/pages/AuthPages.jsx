import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { useAsyncResource } from '../context/useAsyncResource';
import {
  addressAutocomplete,
  validEmail,
  validName,
  validPassword,
  validPhone,
} from '../services/validation';
import Field from '../components/Field';
import Feedback from '../components/Feedback';
import LoadState from '../components/LoadState';
import { PageTitle } from '../components/Layout';
import { Receipt } from './CartPages';

const initialAuthData = { nombre: '', email: '', password: '', confirm: '' };
const nameError = 'Ingresa un nombre de 3 a 100 caracteres.';
const emailError = 'Ingresa un correo válido, por ejemplo nombre@correo.cl.';
const passwordError = 'Usa al menos 8 caracteres y un máximo de 72 bytes.';
const phoneError = 'Ingresa un teléfono válido con 8 a 15 dígitos.';

export function AuthPage({ register = false }) {
  const {
    session,
    sessionLoading,
    sessionError,
    restoreSession,
    login,
    register: createAccount,
  } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState(initialAuthData);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const target = location.state?.from?.pathname || '/perfil';

  if (session) return <Navigate to={session.role === 'admin' ? '/admin' : target} replace />;

  async function submit(event) {
    event.preventDefault();
    if (busy || sessionLoading) return;

    const validation = {};
    if (!validEmail(data.email)) validation.email = emailError;
    if (register && !validName(data.nombre)) validation.nombre = nameError;
    if (!data.password) validation.password = 'Ingresa tu contraseña.';
    else if (register && !validPassword(data.password)) validation.password = passwordError;
    if (register && data.password !== data.confirm)
      validation.confirm = 'Las contraseñas no coinciden.';

    setErrors(validation);
    setError('');
    if (Object.keys(validation).length) return;

    setBusy(true);
    try {
      const current = register ? await createAccount(data) : await login(data.email, data.password);
      navigate(current.role === 'admin' ? '/admin' : target, { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="container login-shell">
      <div className="login-card">
        <p className="eyebrow">TU CUENTA VESPER</p>
        <h1 className="h2">{register ? 'Crear cuenta' : 'Bienvenido de vuelta'}</h1>
        <p>
          {register
            ? 'Guarda tus datos y revisa tus pedidos.'
            : 'Ingresa para continuar tu historia.'}
        </p>
        <LoadState
          loading={sessionLoading}
          error={sessionError}
          retry={restoreSession}
          label="Verificando sesión…"
        />
        <form onSubmit={submit} noValidate>
          <Feedback message={error} />
          {(register
            ? [
                ['nombre', 'Nombre', 'text', 'name'],
                ['email', 'Correo', 'email', 'email'],
                ['password', 'Contraseña', 'password', 'new-password'],
                ['confirm', 'Repetir contraseña', 'password', 'new-password'],
              ]
            : [
                ['email', 'Correo', 'email', 'username'],
                ['password', 'Contraseña', 'password', 'current-password'],
              ]
          ).map(([name, label, type, autoComplete]) => (
            <Field
              key={name}
              name={name}
              label={label}
              type={type}
              value={data[name]}
              error={errors[name]}
              onChange={(event) => setData({ ...data, [name]: event.target.value })}
              autoComplete={autoComplete}
              required
            />
          ))}
          <button className="btn btn-vesper w-100" disabled={busy || sessionLoading}>
            {busy ? 'Procesando…' : register ? 'Crear cuenta' : 'Ingresar'}
          </button>
        </form>
        <p className="mt-3">
          {register ? '¿Ya tienes cuenta?' : '¿Primera vez?'}{' '}
          <Link to={register ? '/login' : '/registro'} state={location.state}>
            {register ? 'Iniciar sesión' : 'Regístrate'}
          </Link>
        </p>
      </div>
    </section>
  );
}

export function ProfilePage() {
  const shop = useShop();
  const location = useLocation();
  const { session, sessionLoading, sessionError, restoreSession } = shop;

  if (sessionLoading || sessionError)
    return (
      <section className="container">
        <PageTitle title="Mi perfil" />
        <LoadState
          loading={sessionLoading}
          error={sessionError}
          retry={restoreSession}
          label="Verificando sesión…"
        />
      </section>
    );
  if (!session) return <Navigate to="/login" state={{ from: location }} replace />;

  return <AccountProfile key={session.id} shop={shop} />;
}

function AccountProfile({ shop }) {
  const { session, saveProfile, listOrders } = shop;
  const [data, setData] = useState(() => ({ ...session, password: '', currentPassword: '' }));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const history = useAsyncResource(listOrders);
  const orders = history.data || [];

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const validation = {};
    if (!validName(data.nombre)) validation.nombre = nameError;
    if (!validEmail(data.email)) validation.email = emailError;
    if (data.telefono.trim() && !validPhone(data.telefono)) validation.telefono = phoneError;
    if (data.password && !validPassword(data.password)) validation.password = passwordError;
    if (
      (data.email.trim().toLowerCase() !== session.email || data.password) &&
      !data.currentPassword
    )
      validation.currentPassword =
        'Confirma tu contraseña actual para cambiar el correo o la contraseña.';
    if (
      [
        data.direccion,
        data.comuna,
        data.region,
        data.numero,
        data.departamento,
        data.codigoPostal,
      ].some((value) => value?.trim())
    ) {
      if (data.direccion.trim().length < 3)
        validation.direccion = 'Ingresa la calle de tu dirección.';
      if (data.comuna.trim().length < 2) validation.comuna = 'Ingresa la comuna de tu dirección.';
      if (data.region.trim().length < 2) validation.region = 'Ingresa la región de tu dirección.';
    }

    setErrors(validation);
    setError('');
    setMessage('');
    if (Object.keys(validation).length) return;

    setBusy(true);
    try {
      const updated = await saveProfile(data);
      setData({ ...updated, password: '', currentPassword: '' });
      setMessage('Perfil actualizado.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="container">
      <PageTitle eyebrow="TU ESPACIO" title="Mi perfil" />
      <div className="row g-4">
        <div className="col-lg-5">
          <form className="panel" onSubmit={submit} noValidate>
            <h2 className="h4">Mis datos</h2>
            <Feedback message={error} />
            <Feedback message={message} type="success" />
            {[
              ['nombre', 'Nombre', 'text', 'name'],
              ['email', 'Correo', 'email', 'email'],
              ['telefono', 'Teléfono', 'tel', 'tel'],
              ['direccion', 'Calle o dirección', 'text'],
              ['numero', 'Número (opcional)', 'text'],
              ['departamento', 'Departamento (opcional)', 'text'],
              ['comuna', 'Comuna', 'text'],
              ['region', 'Región', 'text'],
              ['codigoPostal', 'Código postal (opcional)', 'text'],
              ['password', 'Nueva contraseña (opcional)', 'password', 'new-password'],
              ['currentPassword', 'Contraseña actual', 'password', 'current-password'],
            ].map(([name, label, type, autoComplete]) => (
              <Field
                key={name}
                name={name}
                label={label}
                type={type}
                value={data[name] || ''}
                error={errors[name]}
                autoComplete={autoComplete || addressAutocomplete[name]}
                onChange={(event) => setData({ ...data, [name]: event.target.value })}
              />
            ))}
            <button className="btn btn-vesper" disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar perfil'}
            </button>
          </form>
        </div>
        <div className="col-lg-7">
          <h2 className="h4">Mi historial de compras</h2>
          <LoadState {...history} label="Cargando historial…" />
          {orders.map((order) => (
            <details key={order.id} className="mb-3">
              <summary className="panel">
                Pedido {order.id} · {new Date(order.fecha).toLocaleDateString('es-CL')}
              </summary>
              <Receipt order={order} />
            </details>
          ))}
          {!history.loading && !history.error && !orders.length && (
            <div className="empty-state">
              Aún no tienes pedidos. <Link to="/productos">Explorar catálogo</Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
