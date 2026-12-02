# VESPER — Preparación de la defensa individual

La pauta oficial DSY1104 asigna 60% a la presentación y 40% a la entrega. Evalúa individualmente a cada integrante. Prepara un recorrido con datos ficticios y un catálogo iniciado. Los dos repositorios deben ser públicos y la demostración debe mostrar la API conectada a la base de datos. Puedes ensayar el recorrido con PostgreSQL local. [Despliegue](despliegue.md) · [Indicadores de la defensa](matriz-cumplimiento.md)

## Preguntas probables y respuestas

| Pregunta | Respuesta comprobable | Código para mostrar |
| --- | --- | --- |
| ¿Dónde se usa HTML semántico? | `header` y `nav` organizan la navegación. `main` contiene la vista con un destino para saltar al contenido, y `footer` reúne información del proyecto. Las páginas usan secciones y artículos para contenido temático. | `src/components/Layout.jsx`, `src/pages/InfoPages.jsx`, `src/components/ProductCard.jsx`. |
| ¿Cómo se conserva el diseño y se adapta a móvil? | Bootstrap organiza columnas, utilidades y navegación. La hoja externa define colores, tipografía, transiciones, impresión y reglas responsivas. La portada conserva recursos de VESPER. | Importaciones en `src/main.jsx`, rejilla en `src/pages/CatalogPage.jsx` y reglas en `src/style.css`. |
| ¿Cómo se valida un formulario? | El campo controlado conserva su valor en React. Etiqueta, tipo y validación guían la corrección. El servidor comprueba los DTO y las restricciones de negocio antes de persistir; la API devuelve el error para mostrarlo en la vista. | `src/components/Field.jsx`, `src/pages/AuthPages.jsx` y `ContactPage.jsx`; `cl.vesper.contact.ContactController` y DTO de su paquete. |
| ¿Qué son props, estado y hooks en este proyecto? | Las props entregan el producto y el callback a la tarjeta. Estado local conserva entradas y estados de la vista. Hooks como `useState` y `useEffect` coordinan la reacción a eventos y a cambios externos. | `ProductCard.jsx`, `CatalogPage.jsx`, `AuthPages.jsx`. |
| ¿Para qué se utiliza Context? | Publica estado compartido de cuenta, catálogo y carrito a los componentes que usan `useShop`. Evita pasar ese estado por cada componente intermedio. | `src/context/ShopContext.jsx`, `src/components/Layout.jsx`. |
| ¿Qué aporta React Router? | Vincula rutas a páginas y entrega parámetros, como el ID del producto. `HashRouter` conserva rutas de la aplicación en hosting estático. | `src/main.jsx`, `src/App.jsx`, `src/pages/ProductPage.jsx`. |
| ¿Cómo se demuestra el trabajo con Git? | La rama de desarrollo parte del historial del frontend. `git log --oneline --graph --all` muestra commits reales y `git show <hash>` permite explicar el contenido de uno. | Historial de `Go-tei/vesper` y repositorio backend. |
| ¿Cuál es la diferencia entre Jasmine y Karma? | Jasmine expresa casos, expectativas y dobles de prueba. Karma transforma y ejecuta la suite en Chromium mediante su configuración de navegador e instrumentación. | `karma.conf.cjs`, `tests/index.js`, `tests/`. |
| ¿Qué mide la cobertura? | Istanbul registra sentencias, ramas, funciones y líneas ejecutadas. Ejecutar una rama significa recorrerla. La expectativa del caso comprueba el resultado esperado. | `coverage/index.html`, `coverage/coverage-summary.json`, `docs/cobertura-testing.md`. |
| ¿Qué responsabilidad tienen las capas Spring? | El controlador recibe HTTP y entrega el DTO; el servicio aplica reglas y maneja transacciones; el repositorio realiza consultas; la entidad representa los datos persistentes. | `cl.vesper.catalog.ProductController`, `CatalogService` y repositorios y entidades del paquete. |
| ¿Cómo se conectan JPA, Hibernate, JDBC y PostgreSQL? | JPA describe el mapeo y la persistencia, Hibernate aplica ese mapeo y el controlador JDBC envía consultas a PostgreSQL. Flyway aplica el esquema antes de validar el modelo. | Configuración Spring, clases de catálogo y `src/main/resources/db/migration/`. |
| ¿Qué diferencia al PostgreSQL local de Supabase? | El local permite defensa y pruebas reproducibles. Supabase provee PostgreSQL administrado para que Render mantenga los datos compartidos. Las credenciales JDBC viven en el servidor. | `application.yml`, archivos de entorno de ejemplo y `docs/despliegue.md`. |
| ¿Cómo se usan REST y JSON? | El cliente invoca recursos mediante HTTP. GET consulta, POST crea, PUT actualiza y DELETE retira. Los cuerpos son JSON con campos descritos por DTO. | `src/services/`, `ProductController`, `CategoryController` y `OpenApiConfig.vesperApi`. |
| ¿Cómo se demuestra Swagger con seguridad activa? | Abre la UI, prueba un GET público, obtén el JWT con login y usa **Authorize** para el endpoint protegido. Un cliente autenticado sigue sujeto a su rol. | `/swagger-ui/index.html`, paquetes `cl.vesper.auth` y `cl.vesper.security`. |
| ¿Qué guardan BCrypt y JWT? | BCrypt produce el hash de contraseña comparado en autenticación. El JWT firmado aporta identidad y caducidad a solicitudes privadas. El token de renovación se rota y se almacena mediante una cookie HttpOnly. | `AuthService.login`, `AuthService.refresh`, `JwtTokens.issue`, `JwtTokens.decode` y `src/services/api.js`. |
| ¿Cómo se aplica autorización? | Las rutas React presentan solo las acciones correspondientes. En el servidor, Spring Security comprueba identidad y rol; los servicios acotan el acceso a recursos propios y validan que las cuentas sigan activas. | `AdminPages.jsx`, `SecurityConfig.securityFilterChain`, `AuthService.principal` y `OrderService.find`. |
| ¿Cómo se maneja CORS y la cookie? | Se configuran orígenes explícitos. La Function de Pages reenvía la API con el mismo origen para distinguir sesión de tienda. Las operaciones de cookie exigen cabecera CSRF. | `SecurityRequestFilter.doFilterInternal`, `functions/api/` y `vite.config.js`. |
| ¿Cómo se evita sobreventa o doble pedido? | Una transacción lee precios y toma bloqueos de productos en orden estable. Una clave identifica el intento; su repetición devuelve el resultado conocido. Solo una aprobación aplica el descuento de stock y el vaciado del carrito. | `OrderService.checkout`, `ProductRepository.findAllByIdForUpdate` y migración SQL. |
| ¿Qué ejecutan Cloudflare, Render y Docker? | Cloudflare sirve la compilación y reenvía la API. Render arranca la imagen del backend y supervisa health. Docker compila y ejecuta Spring con Java 21. Secretos y conexión se suministran por entorno. | `functions/api/`, `Dockerfile`, `render.yaml`, `docs/despliegue.md`. |

## Guion de demostración

| Paso | Acción | Qué verificar |
| ---: | --- | --- |
| 1 | Abrir la tienda. | Portada, navegación, logo y catálogo visible. |
| 2 | Registrar una cuenta ficticia. | Interfaz válida y acceso de cliente. |
| 3 | Cerrar e iniciar sesión; recargar. | Sesión restablecida desde cookie durante su vigencia. |
| 4 | Probar correo inválido o contraseña incorrecta. | Mensaje de corrección específico. |
| 5 | Buscar por texto, categoría y oferta y abrir un detalle. | Catálogo persistido y stock visible. |
| 6 | Agregar una unidad al carrito y abrir checkout. | Cantidad, precio y datos de perfil. |
| 7 | Simular rechazo y luego aprobación. | Primero se conserva el carrito; después se abre el comprobante. |
| 8 | Consultar de nuevo el producto. | El stock bajó solo tras la aprobación. |
| 9 | Abrir el pedido desde el historial. | Líneas históricas y total. |
| 10 | Iniciar sesión con la cuenta administradora privada. | Acceso al panel. |
| 11 | Crear, consultar, editar y retirar un producto demostrativo. | Cambios visibles en API y tienda. |
| 12 | Verificar persistencia desde otra sesión o consulta SELECT autorizada. | Si Supabase está conectado, mostrar la fila allí. Para la defensa local, identificar explícitamente la instancia PostgreSQL local. |
| 13 | Probar una operación administrativa con el JWT de cliente. | HTTP 403 y acceso restringido. |
| 14 | Abrir Swagger. | Esquema Bearer, modelos y respuesta REST. |
| 15 | Ejecutar `npm test` y `./mvnw test`. | Resultados de las suites en ejecución. |
| 16 | Abrir cobertura frontend y JaCoCo. | Identificar un caso, una función medida y una rama pendiente. |
| 17 | Mostrar historial Git. | Explicar una modificación real y su razón. |
| 18 | Explicar configuración y comprobar health. | Cloudflare → Render → Supabase. Presentar enlaces externos solo después de verificarlos. |

Para explicar responsabilidades de integrantes, referirse al historial, PR y aportes reales que el equipo pueda sostener. Los nombres de la entrega parcial identifican al equipo académico.
