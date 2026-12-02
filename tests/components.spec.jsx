import { act, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ProductCard } from '../src/components/ProductCard';
import { ProductList } from '../src/components/ProductList';
import Feedback from '../src/components/Feedback';
import Field from '../src/components/Field';
import CatalogPage from '../src/pages/CatalogPage';
import ProductPage from '../src/pages/ProductPage';
import { AuthPage, ProfilePage } from '../src/pages/AuthPages';
import { CartPage, CheckoutPage, SuccessPage, PaymentErrorPage } from '../src/pages/CartPages';
import { formatCLP, priceFor } from '../src/services/store';
import { mount, change, click, submit } from './helpers';

const settle = async (action = () => {}) =>
  act(async () => {
    action();
  });

const product = {
  id: 42,
  nombre: 'Polera Twin Peaks',
  categoria: 'Polera',
  precio: 20000,
  descripcion: 'Polera de algodón inspirada en la Red Room.',
  imagen: 'assets/img/twinpeaks-tee-real.png',
  stock: 4,
  descuento: 0,
};

describe('Componentes React: renderizado, propiedades, estado y eventos', () => {
  let view;
  afterEach(() => {
    if (view) view.unmount();
    view = null;
  });

  it('renderiza los datos del producto recibidos por props', () => {
    view = mount(<ProductCard product={product} onAdd={() => {}} />);
    expect(view.container.textContent).toContain(product.nombre);
    expect(view.container.textContent).toContain(formatCLP(product.precio));
    expect(view.container.querySelector('img').getAttribute('alt')).toBe(product.nombre);
  });

  it('enlaza cada tarjeta al detalle de su producto', () => {
    view = mount(<ProductCard product={product} onAdd={() => {}} />);
    expect(view.container.querySelector('a[href="/productos/42"]')).not.toBeNull();
  });

  it('ejecuta una sola vez el callback al agregar el producto', () => {
    const onAdd = jasmine.createSpy('onAdd');
    view = mount(<ProductCard product={product} onAdd={onAdd} />);
    click(view.container.querySelector('button'));
    expect(onAdd).toHaveBeenCalledOnceWith(product.id);
  });

  it('bloquea la compra de un producto sin stock', () => {
    const onAdd = jasmine.createSpy('onAdd');
    view = mount(<ProductCard product={{ ...product, stock: 0 }} onAdd={onAdd} />);
    const button = view.container.querySelector('button');
    expect(button.disabled).toBeTrue();
    click(button);
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('muestra el precio con descuento y la rebaja del producto', () => {
    const offer = { ...product, descuento: 25 };
    view = mount(<ProductCard product={offer} onAdd={() => {}} />);
    expect(view.container.textContent).toContain(formatCLP(priceFor(offer)));
    expect(view.container.textContent).toContain('25');
  });

  it('renderiza todos los productos de una lista', () => {
    view = mount(
      <ProductList
        products={[product, { ...product, id: 43, nombre: 'Polerón Vesper' }]}
        onAdd={() => {}}
      />,
    );
    expect(view.container.querySelectorAll('article').length).toBe(2);
    expect(view.container.textContent).toContain('Polerón Vesper');
  });

  it('informa cuando la lista de productos está vacía', () => {
    view = mount(<ProductList products={[]} onAdd={() => {}} />);
    expect(view.container.textContent).toContain('No hay productos');
    expect(view.container.querySelector('article')).toBeNull();
  });

  it('oculta el mensaje de error cuando no hay error', () => {
    view = mount(<Feedback message="" />);
    expect(view.container.querySelector('[role="alert"]')).toBeNull();
    expect(view.container.textContent).toBe('');
  });

  it('muestra un error condicional con rol de alerta', () => {
    view = mount(<Feedback message="Correo inválido" />);
    expect(view.container.querySelector('[role="alert"]').textContent).toContain('Correo inválido');
  });

  it('anuncia los mensajes de éxito como estado', () => {
    view = mount(<Feedback message="Producto guardado" type="success" />);
    expect(view.container.querySelector('[role="status"]').textContent).toContain(
      'Producto guardado',
    );
  });

  it('asocia la etiqueta y el valor al campo recibido por props', () => {
    view = mount(<Field label="Nombre" name="nombre" value="Vesper" onChange={() => {}} />);
    const input = view.container.querySelector('input');
    const label = view.container.querySelector('label');
    expect(input.value).toBe('Vesper');
    expect(label.htmlFor).toBe(input.id);
  });

  it('propaga un evento de entrada al callback del campo', () => {
    const onChange = jasmine.createSpy('onChange');
    view = mount(<Field label="Nombre" name="nombre" value="" onChange={onChange} />);
    change(view.container.querySelector('input'), 'Ana');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('actualiza el DOM cuando cambia el estado de un formulario controlado', () => {
    function ControlledForm() {
      const [value, setValue] = useState('');
      return (
        <>
          <Field
            label="Nombre"
            name="nombre"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <output>{value}</output>
        </>
      );
    }
    view = mount(<ControlledForm />);
    change(view.container.querySelector('input'), 'María');
    expect(view.container.querySelector('input').value).toBe('María');
    expect(view.container.querySelector('output').textContent).toBe('María');
  });

  it('muestra el error de validación junto al campo', () => {
    view = mount(
      <Field
        label="Correo"
        name="email"
        value=""
        onChange={() => {}}
        error="Ingresa un correo válido."
      />,
    );
    expect(view.container.textContent).toContain('Ingresa un correo válido.');
    expect(view.container.querySelector('input').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('Catálogo React: filtros y navegación', () => {
  let view;
  const second = {
    ...product,
    id: 43,
    nombre: 'Polerón Vesper',
    categoria: 'Polerón',
    descuento: 20,
  };
  const snapshot = {
    products: [product, second],
    categories: [
      { id: 1, nombre: 'Polera' },
      { id: 2, nombre: 'Polerón' },
    ],
    cart: [],
    session: null,
    users: [],
    orders: [],
    messages: [],
  };
  afterEach(() => {
    if (view) view.unmount();
    view = null;
  });

  it('filtra el catálogo al escribir en el buscador controlado', () => {
    view = mount(<CatalogPage />, { snapshot });
    change(view.container.querySelector('input[type="search"]'), 'Twin');
    expect(view.container.querySelectorAll('article').length).toBe(1);
    expect(view.container.querySelector('article').textContent).toContain('Twin Peaks');
  });

  it('filtra el catálogo al seleccionar una categoría', () => {
    view = mount(<CatalogPage />, { snapshot });
    change(view.container.querySelector('select'), 'Polerón');
    expect(view.container.querySelectorAll('article').length).toBe(1);
    expect(view.container.querySelector('article').textContent).toContain('Polerón Vesper');
  });

  it('muestra solamente productos rebajados en la vista de ofertas', () => {
    view = mount(<CatalogPage offersOnly />, { snapshot, route: '/ofertas' });
    expect(view.container.querySelectorAll('article').length).toBe(1);
    expect(view.container.querySelector('article').textContent).toContain('Polerón Vesper');
  });

  it('informa sin coincidencias cuando ningún producto satisface la búsqueda', () => {
    view = mount(<CatalogPage />, { snapshot });
    change(view.container.querySelector('input[type="search"]'), 'No existe');
    expect(view.container.querySelector('article')).toBeNull();
    expect(view.container.textContent).toContain('No hay productos');
  });
});

describe('Carrito, compra y acceso con operaciones asíncronas', () => {
  let view;
  const client = {
    id: 2,
    nombre: 'Ana Pérez',
    email: 'ana@example.cl',
    telefono: '912345678',
    direccion: 'Avenida Uno 123',
    comuna: 'Santiago',
    region: 'Metropolitana',
    role: 'usuario',
  };
  const order = {
    id: 'prueba-1',
    fecha: '2026-11-05T13:00:00.000Z',
    cliente: { ...client, entrega: 'despacho' },
    items: [{ productId: product.id, nombre: product.nombre, precio: 20000, cantidad: 2 }],
    subtotal: 40000,
    envio: 3990,
    total: 43990,
  };
  const snapshot = {
    products: [product],
    categories: [],
    cart: [{ productId: product.id, cantidad: 2 }],
    session: client,
  };

  afterEach(() => {
    view?.unmount();
    view = null;
  });

  function openCheckout(checkout) {
    view = mount(
      <Routes>
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/compra/:id" element={<SuccessPage />} />
        <Route path="/pago-error" element={<PaymentErrorPage />} />
      </Routes>,
      {
        snapshot: { ...snapshot, checkout, getOrder: async () => order },
        route: '/checkout',
      },
    );
  }

  it('calcula el subtotal y habilita continuar cuando hay stock', () => {
    view = mount(<CartPage />, { snapshot });
    expect(view.container.querySelector('input[type="number"]').value).toBe('2');
    expect(view.container.textContent).toContain(formatCLP(product.precio * 2));
    expect(view.container.querySelector('a[href="/checkout"]')).not.toBeNull();
  });

  it('propaga al servicio la cantidad del producto correcto al salir del campo', async () => {
    const updateQuantity = jasmine.createSpy('updateQuantity').and.resolveTo();
    view = mount(<CartPage />, { snapshot: { ...snapshot, updateQuantity } });
    const quantity = view.container.querySelector('input[type="number"]');
    quantity.focus();
    change(quantity, '3');
    await settle(() => quantity.blur());
    expect(updateQuantity).toHaveBeenCalledOnceWith(product.id, 3);
  });

  it('elimina del carrito el producto elegido por el usuario', async () => {
    const removeFromCart = jasmine.createSpy('removeFromCart').and.resolveTo();
    view = mount(<CartPage />, { snapshot: { ...snapshot, removeFromCart } });
    await settle(() => click(view.container.querySelector('button')));
    expect(removeFromCart).toHaveBeenCalledOnceWith(product.id);
  });

  it('informa el carrito vacío y oculta el acceso al checkout', () => {
    view = mount(<CartPage />, { snapshot: { ...snapshot, cart: [] } });
    expect(view.container.textContent).toContain('Tu carrito está vacío');
    expect(view.container.querySelector('a[href="/checkout"]')).toBeNull();
  });

  it('autocompleta nombre y dirección del usuario en el checkout', () => {
    view = mount(<CheckoutPage />, { snapshot });
    expect(view.container.querySelector('[name="nombre"]').value).toBe(client.nombre);
    expect(view.container.querySelector('[name="direccion"]').value).toBe(client.direccion);
    expect(view.container.querySelector('[name="email"]').value).toBe(client.email);
  });

  it('actualiza el total y oculta la dirección al elegir retiro gratuito', () => {
    view = mount(<CheckoutPage />, { snapshot });
    const button = view.container.querySelector('button');
    expect(button.textContent).toContain(formatCLP(product.precio * 2 + 3990));
    change(view.container.querySelector('#entrega'), 'retiro');
    expect(view.container.querySelector('[name="direccion"]')).toBeNull();
    expect(button.textContent).toContain(formatCLP(product.precio * 2));
  });

  it('navega al comprobante y lo consulta cuando el servicio aprueba la compra', async () => {
    const checkout = jasmine
      .createSpy('checkout')
      .and.resolveTo({ paymentStatus: 'APPROVED', order });
    openCheckout(checkout);
    await settle(() => submit(view.container.querySelector('form')));
    expect(checkout).toHaveBeenCalledOnceWith(
      {
        nombre: client.nombre,
        email: client.email,
        telefono: client.telefono,
        direccion: client.direccion,
        comuna: client.comuna,
        region: client.region,
        entrega: 'despacho',
      },
      { fail: false, idempotencyKey: jasmine.any(String) },
    );
    expect(view.container.querySelector('h1').textContent).toBe('Tu compra fue exitosa');
    expect(view.container.textContent).toContain(order.id);
    expect(view.container.textContent).toContain(formatCLP(order.total));
  });

  it('navega al fallo y permite reintentar cuando se rechaza el pago simulado', async () => {
    const checkout = jasmine.createSpy('checkout').and.resolveTo({ paymentStatus: 'REJECTED' });
    openCheckout(checkout);
    change(view.container.querySelector('#pago'), 'fallido');
    await settle(() => submit(view.container.querySelector('form')));
    expect(checkout).toHaveBeenCalledOnceWith(jasmine.any(Object), {
      fail: true,
      idempotencyKey: jasmine.any(String),
    });
    expect(view.container.querySelector('h1').textContent).toBe('No se pudo realizar el pago');
    expect(view.container.querySelector('a[href="/checkout"]').textContent).toContain('Reintentar');
  });

  it('conserva la clave de compra cuando el servidor no confirma el resultado', async () => {
    const checkout = jasmine.createSpy('checkout').and.rejectWith(new Error('Sin respuesta.'));
    openCheckout(checkout);
    const form = view.container.querySelector('form');
    await settle(() => submit(form));
    expect(view.container.querySelector('[role="alert"]').textContent).toContain('Sin respuesta');
    await settle(() => submit(form));
    expect(checkout.calls.argsFor(0)[1].idempotencyKey).toBe(
      checkout.calls.argsFor(1)[1].idempotencyKey,
    );
  });

  it('impide enviar el checkout con un teléfono inválido', () => {
    const checkout = jasmine.createSpy('checkout');
    openCheckout(checkout);
    change(view.container.querySelector('[name="telefono"]'), '12');
    submit(view.container.querySelector('form'));
    expect(checkout).not.toHaveBeenCalled();
    expect(view.container.querySelector('#telefono-error').textContent).toContain('8 a 15');
  });

  it('muestra las credenciales inválidas sin abandonar el formulario de ingreso', async () => {
    const login = jasmine
      .createSpy('login')
      .and.rejectWith(new Error('Correo o contraseña incorrectos.'));
    view = mount(<AuthPage />, { snapshot: { session: null, login } });
    change(view.container.querySelector('[name="email"]'), client.email);
    change(view.container.querySelector('[name="password"]'), 'incorrecta');
    await settle(() => submit(view.container.querySelector('form')));
    expect(view.container.querySelector('[role="alert"]').textContent).toContain('incorrectos');
    expect(view.container.querySelector('form')).not.toBeNull();
  });

  it('impide registrar cuando la confirmación de contraseña no coincide', () => {
    const register = jasmine.createSpy('register');
    view = mount(<AuthPage register />, { snapshot: { session: null, register } });
    change(view.container.querySelector('[name="password"]'), 'segura123');
    change(view.container.querySelector('[name="confirm"]'), 'otra123');
    submit(view.container.querySelector('form'));
    expect(register).not.toHaveBeenCalled();
    expect(view.container.querySelector('#confirm-error').textContent).toContain('no coinciden');
  });

  for (const [label, path, Component, action] of [
    ['iniciar sesión', '/login', <AuthPage />, 'login'],
    ['registrarse', '/registro', <AuthPage register />, 'register'],
  ]) {
    it(`envía los datos y abre el perfil al ${label}`, async () => {
      const authenticate = jasmine.createSpy(action).and.resolveTo(client);
      view = mount(
        <Routes>
          <Route path={path} element={Component} />
          <Route path="/perfil" element={<h1>Perfil del cliente</h1>} />
        </Routes>,
        { route: path, snapshot: { session: null, [action]: authenticate } },
      );
      if (action === 'register') {
        change(view.container.querySelector('[name="nombre"]'), client.nombre);
        change(view.container.querySelector('[name="confirm"]'), 'segura123');
      }
      change(view.container.querySelector('[name="email"]'), client.email);
      change(view.container.querySelector('[name="password"]'), 'segura123');
      await settle(() => submit(view.container.querySelector('form')));
      expect(authenticate).toHaveBeenCalledTimes(1);
      expect(view.container.querySelector('h1').textContent).toBe('Perfil del cliente');
    });
  }

  it('espera autenticación antes de redirigir desde el perfil', () => {
    view = mount(<ProfilePage />, { snapshot: { session: null, sessionLoading: true } });
    expect(view.container.querySelector('[role="status"]').textContent).toContain(
      'Verificando sesión',
    );
  });

  it('consulta el historial y renderiza el comprobante histórico', async () => {
    const listOrders = jasmine.createSpy('listOrders').and.resolveTo([order]);
    await settle(() => {
      view = mount(<ProfilePage />, { snapshot: { ...snapshot, listOrders } });
    });
    expect(listOrders).toHaveBeenCalledOnceWith({ signal: jasmine.any(AbortSignal) });
    expect(view.container.textContent).toContain(order.id);
  });
});

describe('Estados del catálogo y detalle', () => {
  let view;
  afterEach(() => {
    view?.unmount();
    view = null;
  });

  it('muestra una espera mientras el catálogo se consulta', () => {
    view = mount(<CatalogPage />, {
      snapshot: { products: [], categories: [], catalogLoading: true },
    });
    expect(view.container.querySelector('[role="status"]').textContent).toContain(
      'Cargando catálogo',
    );
    expect(view.container.querySelector('.empty-state')).toBeNull();
  });

  it('permite reintentar una consulta de catálogo fallida', () => {
    const refreshCatalog = jasmine.createSpy('refreshCatalog');
    view = mount(<CatalogPage />, {
      snapshot: { products: [], categories: [], catalogError: 'Sin conexión.', refreshCatalog },
    });
    expect(view.container.querySelector('[role="alert"]').textContent).toContain('Sin conexión');
    click(view.container.querySelector('button'));
    expect(refreshCatalog).toHaveBeenCalledTimes(2);
  });

  it('consulta el detalle del identificador que viene de la ruta', async () => {
    const getProduct = jasmine.createSpy('getProduct').and.resolveTo(product);
    view = mount(
      <Routes>
        <Route path="/productos/:id" element={<ProductPage />} />
      </Routes>,
      { route: '/productos/42', snapshot: { getProduct } },
    );
    expect(view.container.querySelector('[role="status"]').textContent).toContain('Cargando');
    await settle();
    expect(getProduct).toHaveBeenCalledOnceWith('42', { signal: jasmine.any(AbortSignal) });
    expect(view.container.querySelector('h1').textContent).toBe(product.nombre);
  });
});
