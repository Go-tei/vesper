# VESPER — Especificación de requisitos de software

| Dato | Información |
| --- | --- |
| Asignatura | Desarrollo Fullstack II, DSY1104 |
| Entrega | Evaluación Final Transversal |
| Control de versión | Evolución de la ERS v2 de la entrega parcial |
| Integrantes registrados en la entrega parcial | Enzo Carggiolis, Fernando Campos y Marcelo Perez |
| Fecha de revisión | 2 de diciembre de 2026 |
| Fuente de código frontend | [Go-tei/vesper, rama de integración](https://github.com/Go-tei/vesper/tree/feature/fullstack-integration) |
| Fuente de código backend | [Go-tei/vesper-backend](https://github.com/Go-tei/vesper-backend) |

## 1. Propósito y alcance

VESPER es una tienda académica de streetwear inspirada en cine, música, anime, videojuegos y cultura pop. La interfaz React existente conserva el catálogo, el estilo editorial, la navegación y el panel. La versión final desplaza al servidor los datos y las reglas que la entrega parcial simulaba en el navegador.

El alcance comprende catálogo, cuenta, direcciones de perfil, carrito, compra de invitados y clientes, historial, contacto, administración y reportes. El pago académico admite aprobación o rechazo. Los comprobantes se identifican como material académico. Las consultas de contacto se almacenan para gestión desde el panel.

El catálogo inicial reutiliza los activos y los precios del proyecto. Los cambios persistidos previamente en navegadores quedan fuera de la importación. Los criterios funcionales se basan en la ERS original y el enunciado final provisto. La matriz académica documenta el cotejo con la pauta oficial DSY1104. [Matriz de cumplimiento](matriz-cumplimiento.md)

## 2. Actores

| Actor | Facultades |
| --- | --- |
| Visitante | Navegar, consultar catálogo, usar un carrito temporal, comprar como invitado, enviar consultas y registrarse. |
| Cliente registrado | Iniciar y cerrar sesión, recuperar sesión tras recargar, mantener perfil y dirección, usar un carrito persistente y consultar compras propias. |
| Administrador | Acceder al panel, mantener productos, categorías, cuentas y roles, consultar compras y reportes y gestionar mensajes. |
| Operador del despliegue | Configurar permisos de base de datos, variables secretas, migraciones y servicios en nube. |

## 3. Requisitos funcionales

| ID | Requisito | Criterio de aceptación final | Cambio desde la parcial |
| --- | --- | --- | --- |
| RF-01 | Catálogo público en React | El visitante ve imágenes, nombres, categorías, precios y disponibilidad provenientes de la API. | Catálogo relacional inicializado por migración. |
| RF-02 | Búsqueda y filtros | La consulta por texto y los filtros devuelven resultados coherentes. Si no hay coincidencias se muestra un estado vacío. | La API admite texto, categoría, disponibilidad y oferta. |
| RF-03 | Detalle de producto | Se muestra la descripción, imagen, precio y stock. Un producto ausente ofrece regresar al catálogo. | Lectura REST y estado de error. |
| RF-04 | Categorías y ofertas | Cada categoría permite acceder a sus productos. Ofertas presenta artículos con descuentos vigentes y precio efectivo. | Relaciones de categorías en PostgreSQL. |
| RF-05 | Contenido y navegación | Inicio, catálogo, categorías, ofertas, nosotros, blog, artículos y contacto navegan mediante React Router. La portada conserva el recurso de video con imagen alternativa. | Se conservan diseño y activos. |
| RF-06 | Registro y acceso | Se validan datos en interfaz y servidor. Un correo duplicado se rechaza. Un registro público crea un cliente y las credenciales correctas iniciarán sesión. | BCrypt, JWT y restricción de rol en servidor. |
| RF-07 | Perfil y cierre de sesión | La cuenta activa puede actualizar sus datos permitidos y recuperar su sesión al recargar. El cierre impide renovar la sesión terminada. | Perfil persistente y rotación de credenciales de sesión. |
| RF-08 | Carrito persistente | Las cantidades son enteras de 1 a 20 y respetan el stock disponible. Las mutaciones actualizan totales. El cliente recupera el carrito en otra sesión. | Carrito PostgreSQL para cuentas y carrito temporal para visitantes. |
| RF-09 | Checkout validado | Una compra requiere líneas válidas, datos de cliente y modalidad de entrega. El despacho exige una dirección. El servidor calcula todos los importes. | Validación de compra y sincronización de inventario en servidor. |
| RF-10 | Autocompletado | El checkout precarga los datos del perfil y de la dirección cuando están disponibles. El cliente puede revisarlos antes de confirmar. | Datos de cuenta y dirección obtenidos por API. |
| RF-11 | Compra aprobada | Un pago aprobado registra pedido, líneas y pago. Se descuenta stock y se vacía el carrito correspondiente. Se conserva el detalle histórico y se devuelve el comprobante académico. | Transacción y protección de inventario ante concurrencia. |
| RF-12 | Compra rechazada | El rechazo se identifica en la interfaz y permite reintentar. Conserva stock y carrito, y queda excluido de ventas aprobadas. | Registro del pago rechazado, sin pedido de venta. |
| RF-13 | Administración de productos | El administrador crea, consulta, edita y elimina lógicamente. Se validan categoría, precio positivo, descuento y stock entero. | CRUD REST, persistencia y autorización. |
| RF-14 | Administración de categorías | El administrador mantiene categorías, evita duplicados y recibe un conflicto al intentar retirar una categoría con productos activos asociados. | Integridad referencial y comprobación transaccional. |
| RF-15 | Administración de usuarios | Se mantienen datos, roles y estados. Se impiden correos duplicados y acciones que desactiven o degraden al administrador activo o dejen al sistema sin administradores. | Control de rol, estados y contraseñas en el servidor. |
| RF-16 | Pedidos y resúmenes | El administrador consulta pedidos, abre detalles y actualiza estados. El comprobante conserva nombre, precio unitario y cantidad registrados en la compra. | Acceso administrativo y estados persistidos. |
| RF-17 | Historial y reportes | El cliente consulta sus compras. El panel calcula ventas a partir de pagos aprobados e identifica stock crítico de hasta cinco unidades. | Consultas sobre pedidos y productos de base de datos. |
| RF-18 | Acceso administrativo | Un visitante recibe una solicitud de acceso. Un cliente tiene prohibidas las rutas y operaciones administrativas. La API comprueba propiedad de recursos privados. | Control en React y Spring Security, con verificación de propiedad en servicio. |
| RF-19 | Contacto | El formulario valida nombre, correo, asunto y mensaje. El panel puede revisar mensajes y actualizar su estado. | Registro duradero y flujo de gestión. |
| RF-20 | Persistencia e integridad | La base se inicializa con Flyway, preserva datos válidos y aplica restricciones. Una falta de conexión se comunica al usuario. | PostgreSQL es la fuente de verdad compartida. |

## 4. Requisitos no funcionales

| ID | Requisito | Criterio verificable |
| --- | --- | --- |
| RNF-01 | Tecnologías | React, JSX, Vite, Bootstrap, React Router y Context. Spring Boot sobre Java 21, Maven, JPA y Flyway sobre PostgreSQL. |
| RNF-02 | Responsividad e identidad | Interfaz utilizable en escritorio, tablet y móvil. Se mantienen estilos, marca, activos y estructura. Se verifica el inicio, catálogo, checkout y panel a anchos representativos. |
| RNF-03 | Accesibilidad | Estructura semántica, controles etiquetados, navegación por teclado, alternativas de imágenes y notificación de resultados. |
| RNF-04 | Seguridad | Secretos de entorno, BCrypt, JWT de corta duración, renovación en cookie HttpOnly, control de origen y autorización de roles y propietarios. |
| RNF-05 | Integridad | Pesos chilenos enteros con `NUMERIC` y `BigDecimal`, claves y restricciones, control de concurrencia e idempotencia de checkout. |
| RNF-06 | Calidad comprobable | Jasmine y Karma con HTML/LCOV/resumen JSON. JUnit 5 y pruebas de integración sobre PostgreSQL separado cuando disponible. |
| RNF-07 | Operación | Logs del servidor, health de Actuator, Docker y despliegue HTTPS. Se pueden ejecutar ambos proyectos nuevamente a partir de sus repositorios. |
| RNF-08 | Privacidad | La sesión guarda el token de acceso en memoria. Los secretos, contraseñas y hashes quedan fuera de contratos públicos, repositorios y artefactos. |
| RNF-09 | Transparencia | Las vistas de checkout, pago y comprobante comunican que se trata de una simulación académica. |

## 5. Casos de uso

| Caso | Flujo principal | Alternativas |
| --- | --- | --- |
| CU-01 Explorar tienda | Abrir inicio, buscar o filtrar, abrir detalle. | Sin resultados, producto retirado, servicio indisponible. |
| CU-02 Gestionar cuenta | Registrar, iniciar sesión, guardar perfil, recargar, salir. | Correo duplicado, contraseña incorrecta o actualización sensible sin confirmación. |
| CU-03 Comprar | Agregar artículos, editar cantidad, elegir entrega, confirmar simulación aprobada, abrir comprobante. | Stock insuficiente, entrega incompleta, pago rechazado, reintento y repetición idempotente. |
| CU-04 Consultar historial | Acceder al perfil, revisar compras propias y abrir comprobante. | Sesión expirada o pedido que pertenece a otra cuenta. |
| CU-05 Administrar catálogo y cuentas | Iniciar sesión como administrador, crear o editar un registro, verificar su publicación y retirarlo si procede. | Conflicto de categoría, correo duplicado, intento de quitar permisos propios o del último administrador. |
| CU-06 Gestionar operación | Consultar un pedido y actualizar estado, revisar ventas y stock, abrir una consulta y cambiar su estado. | Usuario sin rol, transición inválida o registro ausente. |
| CU-07 Enviar contacto | Completar campos con correo válido, enviar y verificar confirmación. | Datos incompletos o problema de comunicación. |

## 6. Arquitectura, integración y datos

React se compila como frontend estático. El navegador solicita JSON a `/api`. En Cloudflare Pages una Function reenvía esas solicitudes a Spring Boot en Render y conserva la cookie del mismo origen. Spring Security valida identidad y rol. Los servicios aplican reglas dentro de transacciones, y los repositorios JPA acceden a PostgreSQL por JDBC. Flyway administra el esquema y Hibernate valida su correspondencia con las entidades. Supabase provee PostgreSQL administrado.

Los grupos de datos son identidad (`roles`, `users`, `addresses`, `refresh_tokens`), catálogo (`categories`, `products`), compra (`carts`, `cart_items`, `orders`, `order_items`, `payments`) y contacto (`contact_messages`). El nombre y el precio de cada línea se guardan como datos históricos. La dirección de entrega del pedido describe el destino elegido en esa compra.

La tarifa de despacho es **$3.990 CLP** y el retiro cuesta **$0 CLP**. El precio efectivo incorpora el descuento vigente y se redondea al peso. La cantidad nunca supera 20 por producto ni el stock disponible. El comprobante académico usa los importes confirmados por la API.

## 7. Seguridad y trazabilidad

Los controladores reciben DTO validados. Los endpoints privados requieren Bearer JWT. El servidor consulta el usuario activo, la vigencia de su sesión y sus permisos. La renovación emite tokens nuevos y revoca el anterior. El acceso administrativo y la propiedad se comprueban de forma independiente. Los comprobantes de invitado requieren una referencia opaca. Las cookies de producción son seguras, de origen propio y accesibles únicamente mediante HTTP.

| Requisitos | Fuente de implementación | Evidencia que corresponde |
| --- | --- | --- |
| RF-01–RF-05 | `src/App.jsx`, `src/pages/CatalogPage.jsx`, `ProductPage.jsx`, `InfoPages.jsx`, `cl.vesper.catalog` | Suite frontend y recorrido público responsive. |
| RF-06, RF-07, RF-10, RF-18 | `AuthPages.jsx`, `ShopContext.jsx`, `cl.vesper.auth`, `cl.vesper.security` | Registro, autenticación, renovación, restricciones y perfil. |
| RF-08, RF-09, RF-11, RF-12, RF-16, RF-17 | `CartPages.jsx`, `AdminPages.jsx`, `cl.vesper.commerce` | Pruebas de checkout e inventario, historial y panel. |
| RF-13–RF-15 | `AdminPages.jsx`, API de catálogo y usuarios | CRUD administrativo, validación y conflictos. |
| RF-19 | `ContactPage.jsx`, `AdminPages.jsx`, `cl.vesper.contact` | Registro, consulta administrativa, actualización de estado. |
| RF-20 | Migraciones Flyway, configuración Spring y servicios Fetch | Arranque con PostgreSQL, verificación de integridad, resultado persistido y recuperación de conexión. |

Consultar el [informe de testing](cobertura-testing.md) y la [matriz](matriz-cumplimiento.md) para los resultados observados y las comprobaciones pendientes.

## 8. Restricciones

Los datos de demostración son ficticios. Los precios y la tarifa corresponden al alcance académico. La verificación externa depende de acceso a Supabase, Render, Cloudflare y GitHub. La compatibilidad con Safari en iPhone requiere una prueba en ese navegador real. La revisión de interacción en Chromium a tamaños móviles constituye evidencia de responsividad.
