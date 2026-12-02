# VESPER — Manual de usuario

VESPER es una tienda académica de streetwear y cultura pop. La página permite explorar productos, enviar consultas y realizar compras simuladas. Usa datos ficticios durante la demostración. El pago académico se elige desde el formulario y el comprobante sirve como resumen del ejercicio.

## Visitar la tienda

1. Abre VESPER y elige **Catálogo** en la navegación. En una pantalla pequeña toca el botón **Abrir menú**.
2. Escribe el nombre o parte de la descripción en **Buscar**. El selector **Categoría** acota los resultados. **Ofertas** muestra los productos con descuento.
3. Abre una tarjeta para consultar el precio, la descripción y las unidades disponibles.
4. Selecciona una cantidad y agrega el producto. Abre **Carrito** para revisar el resumen.
5. **Nosotros** describe el proyecto, **Blog** contiene el journal de la tienda y **Contacto** registra una consulta. El formulario solicita nombre, correo, asunto y mensaje.

## Crear y mantener una cuenta

1. En **Ingresar**, elige la opción para registrarte. Escribe el nombre, correo y una contraseña de al menos ocho caracteres. Confírmala si el formulario lo pide.
2. Corrige los campos marcados. Si el correo ya existe, usa **Ingresar** con esa cuenta.
3. Una vez conectada la cuenta, abre el perfil desde tu nombre en el menú. Actualiza los datos y la dirección para agilizar el checkout. Para cambios sensibles, el sistema solicita la contraseña actual.
4. En el perfil puedes revisar tu historial y abrir un comprobante. La sesión puede renovarse al recargar durante su vigencia.
5. Presiona **Salir** para terminar la sesión.

## Editar el carrito y simular una compra

1. En **Carrito**, cambia cantidades o quita artículos. Cada producto permite hasta veinte unidades, sujeto al stock disponible.
2. Selecciona **Continuar al checkout**. Revisa o completa nombre, correo y teléfono. La compra admite invitados. Con cuenta, el formulario precarga datos del perfil cuando existen.
3. Elige **Retiro** para costo de entrega cero o **Despacho** por **$3.990 CLP**. Para despacho completa dirección, comuna y región.
4. En el selector de pago académico, elige una aprobación o un rechazo. Confirma una vez y espera el resultado.
5. Si se aprueba la compra, revisa el comprobante, las líneas y el total. Con una cuenta también puedes abrirlo desde el historial. Si compras como invitado, consulta el comprobante en el navegador que originó la compra durante las primeras 24 horas o usa la opción de impresión.
6. Si se rechaza, vuelve al checkout y reintenta. Las líneas permanecen en el carrito. Si aparece un aviso de stock, reduce la cantidad o quita el producto afectado.

## Administrar la tienda

El operador proporciona la cuenta administradora por un canal privado. El registro desde la tienda crea una cuenta de cliente.

| Vista | Tarea |
| --- | --- |
| Resumen | Consultar totales, pedidos recientes y estado del inventario. |
| Productos | Crear, ver, editar o retirar artículos. Completar categoría, descripción, precio, descuento, stock e imagen. |
| Categorías | Dar de alta y editar nombres. Para retirar una categoría primero reasigna o retira los productos activos vinculados. |
| Usuarios | Mantener datos, estado y rol de las cuentas. El sistema protege la cuenta administrativa en uso y al último administrador disponible. |
| Pedidos | Abrir el detalle de una compra y aplicar el siguiente estado válido según su modalidad de entrega. |
| Reportes | Revisar ventas aprobadas y stock crítico. Se consideran críticos los productos con cinco unidades o menos. |
| Contacto | Revisar consultas y cambiar su estado a nuevo, en gestión o resuelto. |
| Perfil | Actualizar datos de la cuenta y cerrar la sesión al terminar. |

Si aparece una alerta de comunicación, espera la recuperación del servicio y usa **Reintentar** cuando esté disponible. El informe de testing identifica el alcance de los recorridos y las capturas. [Cobertura y testing](cobertura-testing.md)

## Capturas de la entrega final

Las capturas corresponden a Chromium con Vite, Spring Boot y PostgreSQL locales, usando cuentas de prueba.

![Inicio de VESPER en una ventana de escritorio de 1440 píxeles.](evidencias/final/inicio-escritorio.png)

![El formulario de checkout permite elegir entrega y resultado del pago simulado.](evidencias/final/checkout-escritorio.png)

![Comprobante académico en Chromium a 390 píxeles.](evidencias/final/comprobante-movil.png)

También puedes abrir la [portada en móvil](evidencias/final/inicio-movil.png), los [reportes del panel](evidencias/reportes-admin-escritorio.png) y la [gestión de consultas](evidencias/contacto-admin-escritorio.png). Playwright WebKit con perfil de iPhone 13 registró la [compra invitada](evidencias/compra-iphone-webkit.png) y la [vista móvil de contacto](evidencias/contacto-admin-webkit-iphone.png).
