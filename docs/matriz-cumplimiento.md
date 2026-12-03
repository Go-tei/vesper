# VESPER — Matriz de cumplimiento de la evaluación final

Cotejo con **DSY1104 Instrucciones y Pauta EFT_EE_EP_Pres_Estudiante**, Duoc UC, 2024. Las pp. 3–6 describen la modalidad, las actividades y los entregables. Las pp. 7–14 contienen los 16 indicadores y sus ponderaciones. La pauta distribuye la Evaluación Final Transversal entre encargo (**40%**) y presentación (**60%**).

La columna de estado registra evidencia disponible. La calificación de cada indicador corresponde al docente según los niveles de la pauta: 100%, 80%, 60%, 30% o 0%. [Informe de testing](cobertura-testing.md)

## Condiciones y entregables oficiales

La pauta prevé **equipos de hasta dos estudiantes** y **evaluación individual** para encargo y presentación (p. 3). La ERS identifica a tres integrantes de la entrega parcial. Quedan por confirmar con el docente la nómina habilitada para esta evaluación y la distribución efectiva de tareas. Los historiales y las PR permiten verificar contribuciones y cambios, cuando estos constan allí. [ERS](ERS-v2.md)

La evaluación continúa el caso semestral e incorpora las retroalimentaciones y correcciones realizadas en las parciales (pp. 2 y 5). VESPER conserva su historial y la interfaz de la entrega anterior. Sin el registro de retroalimentación del curso, queda pendiente confirmar que las correcciones correspondan a todas las observaciones docentes. [Auditoría inicial](auditoria-inicial.md)

| Entregable requerido, p. 5 | Ubicación y constatación |
| --- | --- |
| Enlace GitHub público del frontend | Repositorio público con el historial de integración. [Go-tei/vesper](https://github.com/Go-tei/vesper) · [Rama de integración](https://github.com/Go-tei/vesper/tree/feature/fullstack-integration) |
| Enlace GitHub público del backend | Repositorio independiente accesible en `main`. [Go-tei/vesper-backend](https://github.com/Go-tei/vesper-backend) |
| Proyecto frontend comprimido | `vesper-frontend.zip`. Archivo independiente verificado con `unzip -t`. |
| Proyecto backend comprimido | `vesper-backend.zip`. Archivo independiente verificado con `unzip -t`. |
| Documento ERS | Markdown y PDF. [ERS-v2](ERS-v2.md) |
| Manual de usuario | Markdown y PDF con capturas reales. [Manual de usuario](manual-usuario.md) |
| Documento de cobertura del testing | Markdown, PDF e informes generados. [Cobertura de testing](cobertura-testing.md) |
| Documentación de APIs | Markdown, PDF, OpenAPI y colección Postman. [Documentación de la API](documentacion-api.md) |
| Documento APIs e Integración | Markdown y PDF. [APIs e Integración](apis-integracion.md) |

La pauta exige los enlaces públicos de GitHub y la demostración funcional de la aplicación con base de datos, API REST, Swagger y autenticación (pp. 4–6). El enunciado del proyecto especifica además el alojamiento en Render y Cloudflare Pages con Supabase. Render respondió con estado de salud `UP`, 13 productos de Supabase, OpenAPI con 27 rutas y Swagger UI con HTTP 200. La consulta de identidad sin sesión respondió HTTP 401. Queda por verificar el recorrido desde Cloudflare Pages. [Health en Render](https://vesper-backend-53cp.onrender.com/actuator/health) · [Swagger UI](https://vesper-backend-53cp.onrender.com/swagger-ui/index.html) · [Guía de despliegue](despliegue.md)

## Encargo · 40%

| Indicador y ponderación | Implementación y archivos | Evidencia y prueba asociada | Estado y pendiente |
| --- | --- | --- | --- |
| IE1.1.1 · HTML y CSS · 4% | `Layout.jsx` estructura header, nav, main y footer. `CatalogPage.jsx`, `ProductCard.jsx` e `InfoPages.jsx` usan secciones, artículos, enlaces, imágenes y video. `style.css` y Bootstrap mantienen el diseño entre vistas. | Pruebas de DOM y navegación, capturas y revisión del recurso MP4. | Verificado en Chromium. |
| IE1.2.1 · Validación de formularios en JS · 4% | `Field.jsx` asocia etiquetas, autocomplete y errores específicos. `AuthPages.jsx`, `CartPages.jsx` y `ContactPage.jsx` validan antes de enviar. Los DTO comprueban las entradas en el backend. | Karma verifica formularios y fallos de API. Chromium muestra validación en registro y contacto. JUnit verifica entradas inválidas. | Verificado en pruebas y recorrido local. |
| IE1.3.1 · Repositorio colaborativo · 5% | Historial previo conservado, commits descriptivos, rama frontend y backend independiente en GitHub. | Historial original, PR anteriores y commits de integración consultables en ambos repositorios. | Parcial. Falta confirmar el reparto y los aportes del equipo de hasta dos. El historial de integración del frontend está publicado. |
| IE2.1.1 · Frontend y responsividad · 6% | React/Vite y JSX. Props en `ProductCard.jsx`, estado y hooks en páginas, Context en `ShopContext.jsx`, rutas en `App.jsx` y rejilla Bootstrap. | Pruebas de DOM y estado. Recorrido a 390, 768 y 1440 px en Chromium y perfil móvil en WebKit. | Verificado localmente. Safari en dispositivo físico sigue pendiente del alcance adicional del proyecto. |
| IE2.3.1 · Proceso de testing y pruebas frontend · 5% | Jasmine y Karma con dobles HTTP, eventos DOM e Istanbul. `tests/` y `karma.conf.cjs`. | **76 casos aprobados**. Informes HTML, LCOV y JSON. Casos de renderizado, estado, carrito, login, validación, carga y administración. | Verificado. Cobertura de líneas 82,52%. |
| IE3.1.1 · Backend y base de datos · 6% | Spring Boot y Java 21, servicios transaccionales, JPA/Hibernate, JDBC y PostgreSQL. `application.yml` y migraciones V1/V2. | Health y 17 casos de integración en PostgreSQL local. Migraciones V1 y V2 verificadas en Supabase. Render reportó `UP` y devolvió los 13 productos iniciales. | Integración Spring Boot con PostgreSQL comprobada localmente y en Render con Supabase. [Catálogo público](https://vesper-backend-53cp.onrender.com/api/products) |
| IE3.2.1 · Integración REST y CRUD · 6% | `src/services/` consume controladores Spring mediante Fetch y JSON. GET, POST, PUT y DELETE gestionan el catálogo y sus registros. Swagger publica contratos y autenticación. | CRUD, checkout, inventario y lectura desde otro contexto en local. En Render, el catálogo y Swagger respondieron HTTP 200. OpenAPI publicó 39 operaciones en 27 rutas. | CRUD y comunicación con frontend verificados localmente. API pública comprobada en Render. Queda pendiente el recorrido desde Cloudflare Pages. [OpenAPI](https://vesper-backend-53cp.onrender.com/v3/api-docs) |
| IE3.3.1 · Autenticación y autorización · 4% | Spring Security, BCrypt, JWT, cookie HttpOnly, rotación, revocación, CSRF y autorización por rol y propiedad. Paquetes `auth` y `security`, `OrderService`, `api.js` y guardas React. | Pruebas de credenciales, JWT, renovación, 403, propiedad y revocación. Chromium y WebKit verifican recarga, también en HTTPS local con WebKit. Render devolvió HTTP 401 en `/api/auth/me` sin sesión. | La restricción de acceso se comprobó además en Render. Falta verificar la renovación y persistencia de sesión desde Cloudflare Pages. |

## Defensa individual · 60%

| Indicador y ponderación | Aspecto que deberá explicar cada estudiante | Evidencia a mostrar | Estado |
| --- | --- | --- | --- |
| IE1.1.2 · HTML y CSS · 5% | Justificar etiquetas, estructura, hoja externa y composición responsive. | `Layout.jsx`, `style.css`, navegación y menú móvil. | Guion preparado. Defensa pendiente. |
| IE1.2.2 · Validación de formularios · 5% | Describir etiqueta, autocomplete, validación JavaScript, sugerencia y control de servidor. | `Field.jsx`, `ContactPage.jsx`, `ContactRequest` y error reproducible. | Guion preparado. Defensa pendiente. |
| IE1.3.2 · Operaciones Git · 7% | Mostrar historial, rama, integración y responsabilidades reales del equipo. | `git log`, `git show` y PR o commits que acrediten aportes. | Guion preparado. Faltan nómina, aportes y defensa. |
| IE2.1.2 · Frontend JS y responsividad · 9% | Argumentar React, props, estados, Context, rutas y adaptación con Bootstrap. | Mostrar una tarjeta reutilizada, cambiar un filtro y abrir catálogo a otro ancho. | Guion preparado. Defensa pendiente. |
| IE2.3.2 · Proceso de pruebas frontend · 7% | Explicar configuración, aserciones, dobles, DOM, casos y métricas. | Ejecutar `npm test`, mostrar un caso y abrir el informe HTML. | Guion preparado. Defensa pendiente. |
| IE3.1.2 · Backend y base de datos · 10% | Exponer arquitectura, lógica de negocio, modelo y conexión JDBC. | Mostrar controlador, servicio, entidad, migración, health y consulta de catálogo. | Guion preparado. Defensa pendiente. |
| IE3.2.2 · Integración REST y CRUD · 9% | Argumentar el intercambio HTTP/JSON y mostrar lectura, creación, actualización y eliminación. | Crear un producto, leerlo, editarlo y retirarlo en la tienda y en Swagger. | Guion preparado. Defensa pendiente. |
| IE3.3.2 · Acceso seguro · 8% | Mostrar login, persistencia de sesión, renovación y restricción por rol. | Acceder como cliente, recargar, obtener 403 e ingresar como administrador. | Guion preparado. Defensa pendiente. |

La presentación es en modalidad defensa. Cada estudiante debe responder preguntas y justificar decisiones con lenguaje técnico. La guía contiene preguntas con referencias al código y un recorrido de 18 pasos. [Guía de defensa](defensa-final.md)
