import { api } from './api.js';

export function orderView(order) {
  const customer = order.customer;
  return {
    id: order.id,
    userId: order.userId,
    fecha: order.createdAt,
    cliente: {
      nombre: customer.name,
      email: customer.email,
      telefono: customer.phone,
      entrega: customer.deliveryMethod === 'PICKUP' ? 'retiro' : 'despacho',
      direccion: customer.address,
      comuna: customer.commune,
      region: customer.region,
    },
    items: order.items.map((item) => ({
      productId: item.productId,
      nombre: item.productName,
      cantidad: item.quantity,
      precio: Number(item.unitPrice),
      subtotal: Number(item.subtotal),
    })),
    subtotal: Number(order.subtotal),
    envio: Number(order.shippingCost),
    total: Number(order.total),
    estado: order.status,
    pago: order.paymentStatus,
  };
}

export const orderService = {
  async checkout(details, { fail, idempotencyKey, guestLines }) {
    const shipping = details.entrega === 'despacho';
    const result = await api('/orders', {
      method: 'POST',
      auth: guestLines ? false : true,
      headers: { 'Idempotency-Key': idempotencyKey },
      body: {
        name: details.nombre.trim(),
        email: details.email.trim(),
        phone: details.telefono.trim(),
        deliveryMethod: shipping ? 'SHIPPING' : 'PICKUP',
        address: shipping ? details.direccion.trim() : undefined,
        commune: shipping ? details.comuna.trim() : undefined,
        region: shipping ? details.region.trim() : undefined,
        paymentOutcome: fail ? 'REJECTED' : 'APPROVED',
        items: guestLines?.map(({ productId, cantidad }) => ({ productId, quantity: cantidad })),
      },
    });
    return {
      ...result,
      order: result.order ? orderView(result.order) : null,
    };
  },
  async get(id, receiptToken, { signal } = {}) {
    return orderView(
      await api(`/orders/${encodeURIComponent(id)}`, {
        auth: receiptToken ? false : 'optional',
        headers: receiptToken ? { 'X-Receipt-Token': receiptToken } : undefined,
        signal,
      }),
    );
  },
  async listMine({ signal } = {}) {
    return (await api('/orders/me', { auth: true, signal })).map(orderView);
  },
};
