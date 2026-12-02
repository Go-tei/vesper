# VESPER — Matriz de cumplimiento de la evaluación final

Los 16 indicadores se toman del enunciado recibido. El cotejo con la pauta PDF oficial queda pendiente. Los resultados de las suites están en el [informe de testing](cobertura-testing.md).

## Encargo

| Indicador y requisito | Implementación y archivos | Evidencia y prueba asociada | Estado y pendiente |
| --- | --- | --- | --- |
| IE1.1.1 · HTML y CSS | Navegación y estructura semántica, video, imágenes, botones, formularios, footer, CSS externo y Bootstrap. `Layout.jsx`, `CatalogPage.jsx`, `InfoPages.jsx`, `style.css`. | Renderizado de componentes y capturas de portada y catálogo. | Verificado localmente con Chromium. Portada, menú, catálogo y recurso MP4. |
| IE1.2.1 · Validación de formularios | Etiquetas, autocomplete, validación de entrada, carga y errores de Bean Validation. `Field.jsx`, `AuthPages.jsx`, `ContactPage.jsx`, `CartPages.jsx`, `AuthDtos`, `CommerceModels`. | Casos de formulario, credenciales inválidas y errores de API. | Verificado localmente con Karma, JUnit y recorrido de formularios. |
| IE1.3.1 · Repositorio colaborativo | Historial frontend conservado, rama de integración y repositorio backend independiente. | Historial y PR de la parcial; ramas finales de frontend y backend. | Parcial. Publicación del backend y contribuciones del equipo pendientes de verificación. |
| IE2.1.1 · Frontend y responsividad | React, JSX, props, estado, hooks, rutas y Context. `main.jsx`, `App.jsx`, `ShopContext.jsx`, tarjetas y rejilla responsiva. | DOM y estado en Karma, recorrido a anchos representativos. | Verificado a 390, 768 y 1440 px en Chromium y a 390 px en WebKit emulado. Safari en iPhone físico pendiente. |
| IE2.3.1 · Testing frontend | Jasmine/Karma, Chromium e Istanbul. `tests/` y `karma.conf.cjs`. | `npm test`, informe de casos y salidas HTML, LCOV y JSON. | Verificado. 76 casos Karma aprobados y tres formatos de cobertura. |
| IE3.1.1 · Backend y base de datos | Spring Boot Java 21, JPA, JDBC, Flyway, PostgreSQL. `application.yml`, migraciones V1 y V2, `Dockerfile`. | Arranque, health y catálogo leído desde PostgreSQL. | PostgreSQL 17, Flyway y health verificados localmente. Supabase y Render pendientes de acceso. |
| IE3.2.1 · Integración REST y CRUD | Fetch, JSON, API pública y administrativa, transacciones y Swagger. `src/services/`, controladores y `documentacion-api.md`. | Pruebas de métodos, catálogo, checkout, historial y cambios administrativos. | Verificado localmente. CRUD, compras, inventario y OpenAPI; publicación remota pendiente. |
| IE3.3.1 · Autenticación y autorización | Spring Security, BCrypt, JWT, cookie, CSRF, rol y propietario. Paquetes `auth` y `security`, `OrderService`, `api.js`. | Credenciales, JWT, renovación, revocación y acceso restringido. | Verificado localmente. JWT, permisos y renovación. La sesión y el comprobante también funcionaron en WebKit emulado. Queda pendiente Cloudflare y Safari en iPhone físico. |

## Defensa individual

| Indicador y requisito | Implementación y archivos | Evidencia y prueba asociada | Estado y pendiente |
| --- | --- | --- | --- |
| IE1.1.2 · Defensa HTML y CSS | Semántica, Bootstrap, CSS externo y adaptación por ancho. | Mostrar `Layout.jsx`, `style.css` y apertura de menú móvil. | Guion preparado. Exposición pendiente. |
| IE1.2.2 · Defensa de formularios | Validación, estado de campos y alertas. | Mostrar `Field.jsx`, `ContactPage.jsx`, `ContactRequest` y error reproducible. | Guion preparado. Exposición pendiente. |
| IE1.3.2 · Defensa Git | Ramas, commits verificables y alojamiento. | Ejecutar `git log` y `git show`, presentar la PR si está publicada. | Guion preparado. Exposición y backend público pendientes. |
| IE2.1.2 · Defensa frontend | Props, estado, hooks, Context y rutas. | Mostrar una tarjeta, cambiar el filtro y seguir el estado hasta el DOM. | Guion preparado. Exposición pendiente. |
| IE2.3.2 · Defensa testing | Dobles, DOM en Chromium, aserciones y cobertura. | Ejecutar `npm test`, mostrar un caso y abrir reporte HTML. | Guion preparado. Exposición pendiente. |
| IE3.1.2 · Defensa backend | Capas, DTO, JPA, Hibernate, JDBC, migraciones, Supabase y Docker. | Mostrar clases de catálogo, migración, configuración, health y lectura. | Guion preparado. Exposición pendiente. |
| IE3.2.2 · Defensa REST | Rutas, métodos, códigos, JSON, Fetch y Swagger. | Leer y modificar producto, verificar salida en otra sesión. | Guion preparado. Exposición pendiente. |
| IE3.3.2 · Defensa seguridad | Hash, firma JWT, renovación, permisos y orígenes. | Mostrar `SecurityConfig`, `AuthService`, 403 de cliente y restauración. | Guion preparado. Exposición pendiente. |

La [guía de defensa](defensa-final.md) contiene preguntas, referencias concretas al código y un recorrido de 18 pasos.
