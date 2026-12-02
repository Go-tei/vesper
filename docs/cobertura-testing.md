# VESPER — Cobertura y proceso de testing

La entrega final verifica la interfaz React con Jasmine y Karma, las capas de Spring con JUnit 5 y Mockito y la integración con PostgreSQL aislado. La evidencia de la entrega parcial queda en el historial y junto a los archivos históricos de `docs/evidencias/`. Los resultados actuales se reportan por entorno.

## Resultados de la versión final

<!-- RESULTADOS_FINAL_INICIO -->
Fecha de ejecución **2 de diciembre de 2026**. El backend operó con Java 21 y PostgreSQL 17 aislado. El frontend se ejecutó con Karma 6.4.4, Jasmine y Chromium Headless 156.

| Comprobación | Resultado obtenido | Evidencia |
| --- | --- | --- |
| Frontend `npm test` | **76 aprobadas, 0 fallidas**, incluidas las pruebas de DOM, sesión, llamadas HTTP, tienda y administración. | [Salida Karma](evidencias/final/jasmine-karma-resumen.txt) |
| Frontend `npm run build` | Compilación Vite exitosa. | [Salida Vite](evidencias/final/vite-build.txt). |
| Backend `./mvnw clean package` | **29 aprobadas, 0 fallidas, 0 errores, 0 omitidas**. 17 casos de integración PostgreSQL y 12 unitarios. | [Salida Maven](evidencias/final/maven-resumen.txt) |
| Empaquetado backend | El primer reporte JaCoCo se interrumpió por falta temporal de espacio después de las pruebas. `./mvnw -DskipTests package` recuperó sus datos, generó los informes y empaquetó el JAR. | `target/site/jacoco/` y `target/vesper-backend.jar`. |

### Cobertura instrumental

| Métrica | Frontend · Istanbul | Backend · JaCoCo |
| --- | --- | --- |
| Sentencias / instrucciones | 80,75% (839/1039) | 87,92% (4869/5538) |
| Ramas | 75,74% (759/1002) | 67,96% (246/362) |
| Funciones / métodos | 80,75% (277/343) | 84,48% (294/348) |
| Líneas | 82,52% (746/904) | 88,40% (899/1017) |

Las métricas a ambos lados de cada fila usan los criterios del instrumentador correspondiente.

### Casos backend ejecutados

| Suite | Resultado | Comprobación |
| --- | ---: | --- |
| `AuthServiceTest` y `JwtTokensTest` | 5/5 | Claims, firmas incorrectas, expiración, rol efectivo y credenciales inválidas. |
| `AuthIntegrationTest` | 5/5 | BCrypt, correo único, login, renovación y revocación, titularidad, CSRF y CRUD de cuentas. |
| `CatalogServiceTest` y `ProductTest` | 4/4 | Filtros, nombre de categoría, dinero y stock. |
| `CatalogContactIntegrationTest` | 7/7 | Catálogo persistido, filtros, CRUD, validación y estados de contacto. |
| `ShopOrderTest` | 3/3 | Estados de retiro y despacho y verificación del recibo. |
| `CommerceIntegrationTest` | 5/5 | Rechazo y reintento, total e inventario, propiedad, recibo de invitado, carrera por última unidad e idempotencia. |

### Integración en navegador

El recorrido Chromium registró **22 comprobaciones aprobadas** de la tienda a 390, 768 y 1440 px. Comprobó recursos, registro, recarga de sesión, restricción del panel, checkout, inventario y persistencia entre dos contextos de navegador después de recargar. Confirmó que la compra de invitado conserva su comprobante al recargar mediante cookie HttpOnly y que un contexto sin esa cookie no puede abrirlo. La cuenta pierde acceso al perfil al cerrar sesión. El resumen administrativo se adaptó a 390 px. Una comprobación de invitado independiente registró la conservación del carrito, la cookie limitada al pedido y HTTP 404 desde otro contexto. [Comprobación de invitado](evidencias/final/invitado-chromium.json)

El recorrido administrativo separado registró **5 comprobaciones** de acceso, productos, categorías, usuarios y contacto. [Tienda y resolución de pantallas](evidencias/final/verificacion-chromium.json) · [Recorrido de administración](evidencias/final/administracion-chromium.txt)

Playwright WebKit 26.5 en Linux con perfil emulado de iPhone 13 a 390 px comprobó sesión administrativa al recargar, contacto, compra invitada, inventario, cookie de comprobante, restricción del acceso y cambio de estado. Queda pendiente repetirlo en Safari de un iPhone físico y en HTTPS público. [Recorrido WebKit](evidencias/final/verificacion-webkit.txt)

<!-- RESULTADOS_FINAL_FIN -->

## Estrategia y casos de prueba

| Área | Entrada y acción | Comportamiento esperado |
| --- | --- | --- |
| Componentes y DOM | Montar tarjeta, lista, campo y catálogo con datos controlados. | Props renderizadas, eventos observables y estado fiel al modelo. |
| Catálogo | Buscar y filtrar por categoría y ofertas; consultar texto sin coincidencias. | Resultados, estado vacío o fallo de red visible. |
| Registro y acceso | Enviar credenciales válidas, inválidas o repetidas. | Cuenta cliente u observación de validación. |
| Sesión | Renovar, recargar y salir. | Recuperación durante vigencia y revocación tras cierre. |
| Autorización | Consultar pedido ajeno y operar como administrador desde una cuenta cliente. | Acceso denegado y ausencia de cambios. |
| Carrito | Agregar, editar cantidad, retirar línea. | Contador y subtotal coherentes, cantidades válidas de 1 a 20. |
| Compra | Simular aprobación, rechazo y datos inválidos. | Pedido y stock afectados solo al aprobar. El rechazo conserva el carrito. |
| Concurrencia e idempotencia | Disputar la última unidad o repetir una clave. | Una sola venta; el reintento no descuenta de nuevo. |
| Administración | Mantener productos, categorías, cuentas, estados y consultas. | Cambios persistidos y limitados por rol e integridad. |
| Reportes | Comparar ventas aprobadas y stock crítico con registros. | Agregados derivados de PostgreSQL. |
| Responsividad | Abrir vistas a ancho de móvil, tableta y escritorio. | Navegación utilizable, sin desbordamiento global. |

El estado observado de cada caso se establece por suites, logs y recorridos. La tabla anterior describe la estrategia y resultados esperados.

## Herramientas y aislamiento

- **Jasmine** define casos, expectativas y espías.
- **Karma** ejecuta la suite en Chromium Headless. Webpack y Babel transforman JSX. Istanbul mide sentencias, ramas, funciones y líneas.
- **Montaje React** mediante `act` y `createRoot` para accionar y comprobar cambios del DOM.
- **Mocks HTTP** aíslan el frontend de servicios remotos.
- **JUnit 5 y Mockito** verifican reglas de backend con entradas controladas.
- **Integración** comprueba HTTP y persistencia con PostgreSQL aislado.
- **JaCoCo** registra cobertura de Java.

## Reproducción

Ejecuta estos comandos desde el repositorio frontend.

```bash
npm ci
npm test
npm run build
```

Se requiere Node.js 22.12 o posterior y Chromium o Chrome. La variable `CHROME_BIN` selecciona el ejecutable. Las salidas están en `coverage/index.html`, `coverage/lcov.info` y `coverage/coverage-summary.json`.

Ejecuta estos comandos desde el repositorio backend.

```bash
./mvnw test
./mvnw clean package
```

En Windows utiliza `mvnw.cmd`. El resultado de ejecución se encuentra bajo `target/`. Usa una base separada de producción para las pruebas de integración, según el README del backend.

## Límites

Las métricas de instrumentación reflejan ejecución de código y se interpretan junto con las aserciones. Chromium a distintas anchuras comprueba responsividad. La validación en Safari de iPhone y las comprobaciones de cookies y CORS sobre dominios públicos quedan pendientes de un dispositivo y despliegue disponibles. El pago es una simulación académica.
