import { act } from 'react';
import { Route, Routes } from 'react-router-dom';
import AdminPages from '../src/pages/AdminPages';
import { apiClient, ApiError } from '../src/services/api';
import { change, click, mount, submit } from './helpers';

const admin = { id: 99, role: 'admin', nombre: 'Admin Vesper', email: 'admin@example.com' };
const category = { id: 1, name: 'Polera', description: '', active: true };
const product = {
  id: 31,
  categoryId: category.id,
  category: category.name,
  name: 'Polera de prueba',
  description: 'Una polera para probar el flujo administrativo.',
  price: 20000,
  discount: 10,
  effectivePrice: 18000,
  stock: 5,
  imageUrl: 'assets/img/sopranos-hoodie-real.png',
};
const order = {
  id: '3abb2f25-ff28-46b0-8c04-877fad05473b',
  userId: 42,
  createdAt: '2026-12-02T12:00:00Z',
  customer: {
    name: 'Comprador Ejemplo',
    email: 'comprador@example.com',
    phone: '+56912345678',
    deliveryMethod: 'PICKUP',
  },
  items: [
    {
      productId: 31,
      productName: 'Polera histórica',
      unitPrice: 18000,
      quantity: 1,
      subtotal: 18000,
    },
  ],
  subtotal: 18000,
  shippingCost: 0,
  total: 18000,
  status: 'CONFIRMED',
  paymentStatus: 'APPROVED',
};

async function settle(action = () => {}) {
  await act(async () => {
    action();
  });
}

describe('Administración React con API', () => {
  let view;
  let request;
  let refreshCatalog;

  beforeEach(() => {
    refreshCatalog = jasmine.createSpy('refreshCatalog').and.resolveTo();
  });

  afterEach(() => {
    view?.unmount();
    view = null;
  });

  function mock(routes) {
    request = spyOn(apiClient, 'send').and.callFake(async (path, options) => {
      const handler = routes[`${options.method ?? 'GET'} ${path}`];
      if (!handler) throw new Error(`Petición inesperada a ${path}`);
      return handler(options);
    });
  }

  function open(route = '/admin', snapshot = { session: admin }) {
    view = mount(
      <Routes>
        <Route path="/admin/*" element={<AdminPages />} />
        <Route path="/login" element={<h1>Acceso a Vesper</h1>} />
      </Routes>,
      { route, snapshot: { refreshCatalog, ...snapshot } },
    );
  }

  function field(label) {
    const element = [...view.container.querySelectorAll('label')].find(
      (entry) => entry.textContent === label,
    );
    if (!element) throw new Error(`No se encontró el campo ${label}`);
    return document.getElementById(element.htmlFor);
  }

  function row(content) {
    return [...view.container.querySelectorAll('tbody tr')].find((entry) =>
      entry.textContent.includes(content),
    );
  }

  function form() {
    return view.container.querySelector('form');
  }

  it('redirige al login cuando un visitante abre una ruta administrativa', () => {
    mock({});
    open('/admin/productos', { session: null });
    expect(view.container.textContent).toContain('Acceso a Vesper');
    expect(view.container.textContent).not.toContain('Panel Vesper');
    expect(request).not.toHaveBeenCalled();
  });

  it('espera la restauración de sesión antes de resolver la ruta administrativa', () => {
    mock({});
    open('/admin/productos', { session: null, sessionLoading: true });
    expect(view.container.querySelector('[role="status"]').textContent).toContain(
      'Cargando sesión',
    );
    expect(view.container.textContent).not.toContain('Acceso a Vesper');
    expect(request).not.toHaveBeenCalled();
  });

  it('impide que una cuenta de cliente vea los mantenedores', () => {
    mock({});
    open('/admin/usuarios', { session: { id: 42, role: 'usuario' } });
    expect(view.container.textContent).toContain('Acceso reservado a administradores');
    expect(view.container.querySelector('form')).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });

  it('muestra el resumen del servidor y la navegación de administración', async () => {
    mock({
      'GET /admin/dashboard': () => ({
        productCount: 13,
        userCount: 4,
        orderCount: 0,
        totalSales: 0,
        recentOrders: [],
      }),
      'GET /admin/contact': () => [],
    });
    open();
    expect(view.container.textContent).toContain('Cargando');
    await settle();
    expect(view.container.textContent).toContain('Resumen de la tienda');
    expect(view.container.querySelector('nav[aria-label="Administración"]')).not.toBeNull();
    expect(view.container.querySelector('a[href="/admin/reportes"]')).not.toBeNull();
    expect(view.container.textContent).toContain('Todavía no hay pedidos.');
    expect(request).toHaveBeenCalledWith(
      '/admin/dashboard',
      jasmine.objectContaining({ auth: true }),
    );
  });

  it('crea, consulta, edita y elimina una categoría desde el DOM', async () => {
    let categories = [category];
    mock({
      'GET /products': () => [product],
      'GET /categories': () => categories,
      'POST /categories': ({ body }) => {
        categories = [...categories, { id: 2, ...body }];
      },
      'PUT /categories/2': ({ body }) => {
        categories = categories.map((entry) => (entry.id === 2 ? { ...entry, ...body } : entry));
      },
      'DELETE /categories/2': () => {
        categories = categories.filter((entry) => entry.id !== 2);
      },
    });
    spyOn(window, 'confirm').and.returnValue(true);
    open('/admin/categorias');
    await settle();
    change(field('Nombre de categoría'), 'Colección de prueba');
    await settle(() => submit(form()));
    expect(row('Colección de prueba')).toBeDefined();
    click(row('Colección de prueba').querySelector('button'));
    expect(field('Nombre de categoría').value).toBe('Colección de prueba');
    change(field('Nombre de categoría'), 'Colección editada');
    await settle(() => submit(form()));
    expect(row('Colección editada')).toBeDefined();
    await settle(() => click(row('Colección editada').querySelectorAll('button')[1]));
    expect(row('Colección editada')).toBeUndefined();
    expect(refreshCatalog).toHaveBeenCalledTimes(3);
    expect(window.confirm).toHaveBeenCalledTimes(1);
  });

  it('muestra el conflicto del servidor al eliminar una categoría con productos', async () => {
    mock({
      'GET /products': () => [product],
      'GET /categories': () => [category],
      'DELETE /categories/1': () => {
        throw new ApiError('La categoría tiene productos.', 409);
      },
    });
    spyOn(window, 'confirm').and.returnValue(true);
    open('/admin/categorias');
    await settle();
    await settle(() => click(row(category.name).querySelectorAll('button')[1]));
    expect(view.container.querySelector('[role="alert"]').textContent).toContain('tiene productos');
    expect(row(category.name)).toBeDefined();
    expect(refreshCatalog).not.toHaveBeenCalled();
  });

  it('guarda, edita y elimina un producto con datos de la API', async () => {
    let stored = null;
    mock({
      'GET /products': () => (stored ? [stored] : []),
      'GET /products/31': () => stored,
      'GET /categories': () => [category],
      'POST /products': ({ body }) => {
        stored = { ...product, ...body };
      },
      'PUT /products/31': ({ body }) => {
        stored = { ...stored, ...body };
      },
      'DELETE /products/31': () => {
        stored = null;
      },
    });
    spyOn(window, 'confirm').and.returnValue(true);
    open('/admin/productos/nuevo');
    await settle();
    change(field('Nombre del producto'), 'Polera de presentación');
    change(field('Precio en pesos chilenos'), '20000');
    change(field('Stock disponible'), '8');
    change(field('Descuento (%)'), '10');
    change(field('Descripción'), 'Una polera para probar el flujo administrativo.');
    await settle(() => submit(form()));
    expect(stored).toEqual(jasmine.objectContaining({ categoryId: 1, stock: 8, discount: 10 }));
    expect(view.container.querySelector('a[href="/productos/31"]')).not.toBeNull();
    await settle(() => click(view.container.querySelector('a[href="/admin/productos/31"]')));
    expect(field('Stock disponible').value).toBe('8');
    change(field('Stock disponible'), '4');
    await settle(() => submit(form()));
    expect(stored.stock).toBe(4);
    await settle(() => click(row('Polera de presentación').querySelector('button')));
    expect(stored).toBeNull();
    expect(view.container.textContent).toContain('No hay productos');
  });

  it('impide guardar un producto sin stock válido', async () => {
    mock({ 'GET /categories': () => [category] });
    open('/admin/productos/nuevo');
    await settle();
    change(field('Nombre del producto'), product.name);
    change(field('Precio en pesos chilenos'), '20000');
    change(field('Stock disponible'), '-1');
    change(field('Descripción'), product.description);
    await settle(() => submit(form()));
    expect(view.container.querySelector('[role="alert"]').textContent).toContain('stock entero');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('no elimina un producto cuando el administrador cancela la confirmación', async () => {
    mock({ 'GET /products': () => [product] });
    spyOn(window, 'confirm').and.returnValue(false);
    open('/admin/productos');
    await settle();
    click(row(product.name).querySelector('button'));
    expect(request).toHaveBeenCalledTimes(1);
    expect(row(product.name)).toBeDefined();
  });

  it('crea y administra un usuario con rol y estado', async () => {
    let user;
    mock({
      'GET /users': () => (user ? [user] : []),
      'GET /users/42': () => user,
      'GET /admin/orders': () => [order],
      'POST /users': ({ body: { password, ...body } }) => {
        expect(password).toBe('Ejemplo-Seguro-42');
        user = { id: 42, ...body };
      },
      'PUT /users/42': ({ body: { password, ...body } }) => {
        expect(password).toBeUndefined();
        user = { ...user, ...body };
      },
      'DELETE /users/42': () => {
        user = { ...user, active: false };
      },
    });
    spyOn(window, 'confirm').and.returnValue(true);
    open('/admin/usuarios/nuevo');
    await settle();
    change(field('Nombre completo'), 'Comprador Ejemplo');
    change(field('Correo electrónico'), 'comprador@example.com');
    change(field('Contraseña'), 'Ejemplo-Seguro-42');
    await settle(() => submit(form()));
    expect(row('Comprador Ejemplo').textContent).toContain('Cliente');
    await settle(() => click(view.container.querySelector('a[href="/admin/usuarios/42"]')));
    expect(field('Nueva contraseña (opcional)').value).toBe('');
    expect(view.container.textContent).toContain('Historial de compras');
    change(field('Rol'), 'ADMIN');
    await settle(() => submit(form()));
    expect(row('Comprador Ejemplo').textContent).toContain('Administrador');
    await settle(() => click(row('Comprador Ejemplo').querySelector('button')));
    expect(row('Comprador Ejemplo').textContent).toContain('Inactivo');
    expect(row('Comprador Ejemplo').querySelector('button').disabled).toBeTrue();
  });

  it('solicita confirmar la contraseña actual antes de cambiar el correo del perfil', async () => {
    const saveProfile = jasmine.createSpy('saveProfile').and.resolveTo();
    open('/admin/perfil', { session: admin, saveProfile });
    change(field('Correo electrónico'), 'vesper@example.com');
    await settle(() => submit(form()));
    expect(view.container.querySelector('[role="alert"]').textContent).toContain(
      'contraseña actual',
    );
    expect(saveProfile).not.toHaveBeenCalled();
    change(field('Contraseña actual'), 'Ejemplo-Seguro-42');
    await settle(() => submit(form()));
    expect(saveProfile).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({
        email: 'vesper@example.com',
        currentPassword: 'Ejemplo-Seguro-42',
      }),
    );
    expect(view.container.querySelector('[role="status"]').textContent).toContain(
      'Perfil actualizado',
    );
    expect(field('Contraseña actual').value).toBe('');
  });

  it('consulta el comprobante histórico y actualiza un estado permitido', async () => {
    let current = order;
    mock({
      [`GET /orders/${order.id}`]: () => current,
      [`PATCH /admin/orders/${order.id}/status`]: ({ body }) => {
        current = { ...current, status: body.status };
      },
    });
    open(`/admin/ordenes/${order.id}`);
    await settle();
    expect(view.container.textContent).toContain('Polera histórica');
    expect(view.container.textContent).toContain('Confirmado');
    await settle(() => click(view.container.querySelector('article button')));
    expect(current.status).toBe('PROCESSING');
    expect(view.container.textContent).toContain('En preparación');
    expect(view.container.querySelector('article button').textContent).toContain(
      'Listo para retiro',
    );
  });

  it('muestra reportes de ventas e inventario del servidor', async () => {
    mock({
      'GET /admin/reports/sales': () => ({
        orderCount: 1,
        unitsSold: 1,
        totalSales: 18000,
        topProducts: [
          { productId: 31, productName: 'Polera histórica', unitsSold: 1, totalSales: 18000 },
        ],
      }),
      'GET /admin/reports/stock': () => ({
        criticalProducts: [product],
        categories: [
          { categoryId: 1, categoryName: category.name, productCount: 1, unitsInStock: 5 },
        ],
      }),
    });
    open('/admin/reportes');
    await settle();
    expect(row('Polera histórica')).toBeDefined();
    expect(row('Actualizar stock').textContent).toContain(product.name);
    expect(row('Actualizar stock').querySelector('a').getAttribute('href')).toBe(
      '/admin/productos/31',
    );
    expect(view.container.textContent).toContain('Inventario por categoría');
  });

  it('actualiza el estado de una consulta de contacto', async () => {
    let message = {
      id: 71,
      subject: 'Tallas y stock',
      name: 'Comprador Ejemplo',
      email: 'comprador@example.com',
      message: '¿Cuándo reponen la polera?',
      status: 'NEW',
      createdAt: order.createdAt,
    };
    mock({
      'GET /admin/contact': () => [message],
      'PATCH /admin/contact/71/status': ({ body }) => {
        message = { ...message, ...body };
      },
    });
    open('/admin/contacto');
    await settle();
    expect(view.container.textContent).toContain(message.message);
    change(field('Estado de la consulta de Comprador Ejemplo'), 'RESOLVED');
    await settle(() => submit(form()));
    expect(message.status).toBe('RESOLVED');
    expect(view.container.textContent).toContain('Estado de la consulta actualizado.');
  });

  it('reintenta una consulta tras un error de comunicación', async () => {
    let calls = 0;
    mock({
      'GET /products': () => {
        if (calls++ === 0) throw new ApiError('No se pudo conectar con VESPER.');
        return [product];
      },
    });
    open('/admin/productos');
    await settle();
    const error = view.container.querySelector('[role="alert"]');
    expect(error.textContent).toContain('No se pudo conectar');
    expect(view.container.textContent).not.toContain('No hay productos');
    await settle(() => click(error.querySelector('button')));
    expect(row(product.name)).toBeDefined();
  });
});
