import { act } from 'react';
import { apiClient } from '../src/services/api';
import { starkenService } from '../src/services/shippingService';
import { formatCLP } from '../src/services/store';
import { CheckoutPage } from '../src/pages/CartPages';
import { change, click, mount, submit } from './helpers';

const cities = {
  origins: [
    { code: 1, name: 'La Serena' },
    { code: 2, name: 'Santiago' },
  ],
  destinations: [
    { code: 3, name: 'Concepción' },
    { code: 4, name: 'Quilpué' },
  ],
};
const parcel = {
  originCode: 2,
  destinationCode: 3,
  weightKg: 1.5,
  lengthCm: 30,
  widthCm: 25,
  heightCm: 10,
};

const settle = async (action = () => {}) =>
  act(async () => {
    action();
  });

describe('Consulta de despacho Starken desde el checkout', () => {
  let view;
  let checkout;
  let quote;
  let branches;

  beforeEach(() => {
    checkout = jasmine.createSpy('checkout');
    spyOn(starkenService, 'cities').and.resolveTo(cities);
    quote = spyOn(starkenService, 'quote').and.resolveTo([
      { delivery: 'AGENCIA', service: 'NORMAL', price: 5200, days: 2 },
      { delivery: 'DOMICILIO', service: 'NORMAL', price: 6500, days: 3 },
    ]);
    branches = spyOn(starkenService, 'branches').and.resolveTo([
      { code: 99, name: 'Sucursal Centro', address: 'Calle Uno 20', commune: 'Concepción' },
    ]);
    view = mount(<CheckoutPage />, {
      snapshot: {
        session: { nombre: 'Ana Pérez', email: 'ana@example.cl', telefono: '912345678' },
        products: [{ id: 15, precio: 20000, stock: 5, nombre: 'Polera de prueba' }],
        cart: [{ productId: 15, cantidad: 2 }],
        checkout,
      },
    });
  });

  afterEach(() => view.unmount());

  const find = (selector) => view.container.querySelector(selector);
  const button = (label) =>
    [...view.container.querySelectorAll('button')].find((entry) =>
      entry.textContent.includes(label),
    );

  async function openQuote() {
    await settle(() => change(find('#entrega'), 'starken'));
  }

  async function enterPackage() {
    await settle(() => change(find('#starken-destination'), String(parcel.destinationCode)));
    for (const key of ['weightKg', 'lengthCm', 'widthCm', 'heightCm']) {
      change(find(`#starken-${key}`), String(parcel[key]));
    }
  }

  it('ofrece una consulta separada sin modificar ni iniciar el pago del pedido', async () => {
    await openQuote();
    expect(view.container.textContent).toContain('precios de referencia');
    expect(button('Confirmar compra simulada')).toBeUndefined();
    expect(find('#pago')).toBeNull();

    submit(find('form'));
    expect(checkout).not.toHaveBeenCalled();

    change(find('#entrega'), 'retiro');
    expect(find('#starken-title')).toBeNull();
    expect(find('#pago')).not.toBeNull();
    expect(button('Confirmar compra simulada').textContent).toContain(formatCLP(40000));

    change(find('#entrega'), 'despacho');
    expect(button('Confirmar compra simulada').textContent).toContain(formatCLP(43990));
  });

  it('preselecciona Santiago y filtra localidades por nombre sin acentos', async () => {
    await openQuote();
    expect(find('#starken-origin').value).toBe('2');
    change(find('#starken-destination-search'), 'concepcion');
    expect([...find('#starken-destination').options].map((option) => option.value)).toEqual([
      '',
      '3',
    ]);
    await settle(() => change(find('#starken-destination'), '3'));
    expect(branches).toHaveBeenCalledOnceWith(3, { signal: jasmine.any(AbortSignal) });
    expect(find('#starken-branch option[value="99"]').textContent).toContain(
      'Sucursal Centro · Concepción',
    );
    change(find('#starken-branch'), '99');
    expect(view.container.textContent).toContain('Calle Uno 20, Concepción');
  });

  it('exige dimensiones reales y muestra las tarifas en CLP hasta cambiar el paquete', async () => {
    await openQuote();
    click(button('Cotizar envío'));
    expect(quote).not.toHaveBeenCalled();
    expect(find('#starken-weightKg-error').textContent).toContain('entre 0,001 y 1000');

    await enterPackage();
    change(find('#starken-weightKg'), '1.2345');
    click(button('Cotizar envío'));
    expect(quote).not.toHaveBeenCalled();
    expect(find('#starken-weightKg-error').textContent).toContain('hasta tres decimales');
    change(find('#starken-weightKg'), String(parcel.weightKg));
    await settle(() => click(button('Cotizar envío')));
    expect(quote).toHaveBeenCalledOnceWith(parcel, { signal: jasmine.any(AbortSignal) });
    expect(view.container.textContent).toContain('AGENCIA');
    expect(view.container.textContent).toContain(formatCLP(5200));
    expect(view.container.textContent).toContain(formatCLP(6500));
    expect(view.container.textContent).toContain('2 días');

    change(find('#starken-lengthCm'), '35');
    expect(view.container.textContent).not.toContain(formatCLP(5200));
    expect(checkout).not.toHaveBeenCalled();
  });

  it('informa falta de tarifa y enlaza el sitio oficial si falla la consulta de sucursales', async () => {
    branches.and.rejectWith(new Error('No se pudieron consultar las sucursales.'));
    quote.and.resolveTo([]);
    await openQuote();
    await enterPackage();
    await settle(() => click(button('Cotizar envío')));
    expect(view.container.textContent).toContain('No se pudieron consultar las sucursales.');
    expect(view.container.textContent).toContain('no devolvió tarifas');
    expect(find('a[href="https://www.starken.cl/red-starken"]')).not.toBeNull();
  });
});

describe('Servicio REST de Starken', () => {
  it('envía solo códigos de las localidades y medidas del paquete en la cotización', async () => {
    const send = spyOn(apiClient, 'send').and.resolveTo([]);
    await starkenService.quote(parcel);
    expect(send).toHaveBeenCalledOnceWith('/shipping/starken/quote', {
      method: 'POST',
      body: parcel,
      signal: undefined,
    });
  });
});
