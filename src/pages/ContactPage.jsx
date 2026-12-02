import { useRef, useState } from 'react';
import { useShop } from '../context/ShopContext';
import { contactService } from '../services/contactService';
import { PageTitle } from '../components/Layout';
import Field from '../components/Field';
import Feedback from '../components/Feedback';

const fields = { name: 'nombre', email: 'email', subject: 'motivo', message: 'mensaje' };
const subjects = ['Consulta por producto', 'Tallas y stock', 'Colaboración', 'Otro'];

function validate({ name, email, subject, message }) {
  const errors = {};
  if (name.length < 3 || name.length > 100)
    errors.nombre = 'Escribe un nombre de 3 a 100 caracteres.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
    errors.email = 'Escribe un correo válido, por ejemplo nombre@dominio.cl.';
  if (!subjects.includes(subject)) errors.motivo = 'Selecciona un motivo de la lista.';
  if (message.length < 10 || message.length > 2000)
    errors.mensaje = 'Escribe un mensaje de 10 a 2000 caracteres.';
  return errors;
}

export default function ContactPage() {
  const { session } = useShop();
  const [draft, setDraft] = useState({ motivo: '', mensaje: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const sending = useRef(false);
  const nombre = draft.nombre ?? session?.nombre ?? '';
  const email = draft.email ?? session?.email ?? '';

  function change(event) {
    const { name, value } = event.target;
    setDraft((previous) => ({ ...previous, [name]: value }));
    setFieldErrors((previous) => ({ ...previous, [name]: undefined }));
    setSent(false);
  }

  async function submit(event) {
    event.preventDefault();
    if (sending.current) return;
    setSent(false);
    setError('');
    const data = {
      name: nombre.trim(),
      email: email.trim(),
      subject: draft.motivo,
      message: draft.mensaje.trim(),
    };
    const errors = validate(data);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setError('Revisa los campos indicados antes de enviar la consulta.');
      return;
    }

    sending.current = true;
    setPending(true);
    try {
      await contactService.send(data);
      setSent(true);
      setDraft((previous) => ({ ...previous, motivo: '', mensaje: '' }));
    } catch (problem) {
      setFieldErrors(
        Object.fromEntries(
          Object.entries(problem.details?.fieldErrors ?? {})
            .filter(([key]) => Object.prototype.hasOwnProperty.call(fields, key))
            .map(([key, description]) => [fields[key], description]),
        ),
      );
      setError(problem.message || 'No se pudo enviar la consulta. Inténtalo nuevamente.');
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <section className="container">
      <PageTitle eyebrow="HABLEMOS" title="Contacto">
        Consultas de stock, tallas y colaboraciones. Estamos al otro lado.
      </PageTitle>
      <form
        className="panel mx-auto"
        style={{ maxWidth: 760 }}
        onSubmit={submit}
        noValidate
        aria-busy={pending}
      >
        <Feedback message={error} />
        <Feedback type="success" message={sent ? 'Tu consulta quedó registrada.' : ''} />
        <fieldset disabled={pending}>
          <legend className="visually-hidden">Datos de la consulta</legend>
          <div className="row">
            <div className="col-md-6">
              <Field
                label="Nombre"
                name="nombre"
                value={nombre}
                onChange={change}
                error={fieldErrors.nombre}
                autoComplete="name"
                required
                minLength={3}
                maxLength={100}
              />
            </div>
            <div className="col-md-6">
              <Field
                label="Correo"
                name="email"
                type="email"
                value={email}
                onChange={change}
                error={fieldErrors.email}
                autoComplete="email"
                required
                maxLength={254}
              />
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="motivo">
              Motivo
            </label>
            <select
              className={`form-select${fieldErrors.motivo ? ' is-invalid' : ''}`}
              id="motivo"
              name="motivo"
              value={draft.motivo}
              onChange={change}
              aria-invalid={Boolean(fieldErrors.motivo)}
              aria-describedby={fieldErrors.motivo ? 'motivo-error' : undefined}
              required
            >
              <option value="">Selecciona un motivo</option>
              {subjects.map((subject) => (
                <option key={subject}>{subject}</option>
              ))}
            </select>
            {fieldErrors.motivo && (
              <div id="motivo-error" className="invalid-feedback">
                {fieldErrors.motivo}
              </div>
            )}
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="mensaje">
              Mensaje
            </label>
            <textarea
              className={`form-control${fieldErrors.mensaje ? ' is-invalid' : ''}`}
              id="mensaje"
              name="mensaje"
              rows={5}
              minLength={10}
              maxLength={2000}
              value={draft.mensaje}
              onChange={change}
              aria-invalid={Boolean(fieldErrors.mensaje)}
              aria-describedby={fieldErrors.mensaje ? 'mensaje-error' : undefined}
              required
            />
            {fieldErrors.mensaje && (
              <div id="mensaje-error" className="invalid-feedback">
                {fieldErrors.mensaje}
              </div>
            )}
          </div>
          <button type="submit" className="btn btn-vesper" disabled={pending}>
            {pending ? 'Enviando consulta…' : 'Enviar consulta'}
          </button>
        </fieldset>
      </form>
    </section>
  );
}
