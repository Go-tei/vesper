import { act } from 'react';
import ContactPage from '../src/pages/ContactPage';
import { apiClient, ApiError } from '../src/services/api';
import { change, mount, submit } from './helpers';

async function settle(action = () => {}) {
  await act(async () => {
    action();
  });
}

describe('Contacto React con API', () => {
  let view;
  let request;

  beforeEach(() => {
    request = spyOn(apiClient, 'send').and.resolveTo({ id: 1, status: 'NEW' });
  });

  afterEach(() => view?.unmount());

  function open(session = null) {
    view = mount(<ContactPage />, { snapshot: { session } });
  }

  function validDraft() {
    change(view.container.querySelector('#nombre'), 'Cliente Ejemplo');
    change(view.container.querySelector('#email'), 'cliente@example.com');
    change(view.container.querySelector('#motivo'), 'Tallas y stock');
    change(view.container.querySelector('#mensaje'), '¿Tienen la talla M disponible?');
  }

  it('autocompleta nombre y correo de la sesión', () => {
    open({ nombre: 'Cliente Ejemplo', email: 'cliente@example.com' });
    expect(view.container.querySelector('#nombre').value).toBe('Cliente Ejemplo');
    expect(view.container.querySelector('#email').value).toBe('cliente@example.com');
  });

  it('muestra indicaciones específicas y evita enviar una consulta incompleta', async () => {
    open();
    await settle(() => submit(view.container.querySelector('form')));
    expect(view.container.querySelectorAll('[aria-invalid="true"]').length).toBe(4);
    expect(view.container.querySelector('#email-error').textContent).toContain('nombre@dominio.cl');
    expect(request).not.toHaveBeenCalled();
  });

  it('envía la consulta y previene un envío duplicado mientras espera la respuesta', async () => {
    let complete;
    request.and.returnValue(
      new Promise((resolve) => {
        complete = resolve;
      }),
    );
    open();
    validDraft();
    const form = view.container.querySelector('form');
    submit(form);
    submit(form);
    expect(form.querySelector('button').disabled).toBeTrue();
    expect(request).toHaveBeenCalledOnceWith('/contact', {
      method: 'POST',
      body: {
        name: 'Cliente Ejemplo',
        email: 'cliente@example.com',
        subject: 'Tallas y stock',
        message: '¿Tienen la talla M disponible?',
      },
    });
    await settle(() => complete({ id: 1, status: 'NEW' }));
    expect(form.querySelector('[role="status"]').textContent).toContain(
      'Tu consulta quedó registrada.',
    );
    expect(view.container.querySelector('#mensaje').value).toBe('');
    expect(form.querySelector('button').disabled).toBeFalse();
  });

  it('conserva los datos cuando el servidor rechaza el envío y muestra el mensaje', async () => {
    request.and.rejectWith(
      new ApiError('No se pudo procesar la consulta.', 400, {
        fieldErrors: { message: 'Revisa el contenido del mensaje.' },
      }),
    );
    open();
    validDraft();
    await settle(() => submit(view.container.querySelector('form')));
    expect(view.container.querySelector('[role="alert"]').textContent).toContain(
      'No se pudo procesar',
    );
    expect(view.container.querySelector('#mensaje-error').textContent).toContain(
      'Revisa el contenido',
    );
    expect(view.container.querySelector('#mensaje').value).toContain('talla M');
  });
});
