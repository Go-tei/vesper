# VESPER — Auditoría inicial de la entrega final

Se inspeccionó `Go-tei/vesper` en el commit `f25ae0d6fc82d53c378752b7f45e13a9d8742cd9`, antes de migrar la aplicación. La rama de desarrollo conserva ese historial. El enunciado aportado enumera los indicadores finales. Los PDF versionados son documentos de VESPER de la entrega parcial. El PDF oficial de la evaluación final queda pendiente de cotejo.

| Elemento revisado | Hallazgo en el punto de partida | Trabajo derivado |
| --- | --- | --- |
| `package.json`, `package-lock.json`, `vite.config.js` | React 19, Vite, Bootstrap 5, Node ≥22.12 y compilación con base relativa. El lockfile hace reproducible la resolución. | Mantener versiones y base relativa. Añadir reenvío de API para desarrollo y configurar el origen en cada alojamiento. |
| `src/main.jsx`, `src/App.jsx`, `src/components/` | Montaje con `HashRouter`, layout semántico, tarjetas y formularios reutilizables. Las restricciones se resuelven en páginas. | Conservar rutas y presentación. Esperar resolución de sesión al entrar a rutas privadas. |
| `src/context/ShopContext.jsx`, `src/services/store.js` | Un store síncrono centraliza persistencia, contraseñas de demostración, roles, CRUD, carrito, pedidos y contacto. `useSyncExternalStore` publica los cambios. | Sustituir reglas y datos productivos por la API asíncrona. Mantener persistencia local solo para el carrito invitado, si se usa. |
| `src/data/`, `public/assets/` | 13 productos, 3 categorías, 3 ofertas, artículos, imágenes y video. La semilla también incluía dos cuentas de demostración. | Importar exclusivamente productos y categorías. Reutilizar artículos, imágenes, video, marca y textos. |
| `src/pages/`, `src/style.css` | Flujo público, tienda, perfil, checkout de invitado, contacto y panel. Diseño oscuro, estilos de impresión y rejillas Bootstrap. | Vincular cada mutación a API, conservar navegación y añadir estados explícitos de carga, éxito y error. |
| `tests/`, `karma.conf.cjs`, `docs/cobertura-testing.md` | Jasmine/Karma en Chromium e instrumentación Istanbul. La parcial registró 56 casos aprobados en noviembre de 2026. | Migrar el aislamiento a mocks HTTP y ejecutar de nuevo. Agregar verificaciones de backend sobre PostgreSQL separado. |
| `docs/ERS-v2.md` | Los RF-01–RF-20 incluyen compra invitada, descuentos, límite de 20, recepción de contacto y protecciones administrativas simuladas. | Mantener los identificadores y actualizar sus criterios para persistencia, servidor y autorización por propietario. |
| `README.md`, `.github/workflows/`, `scripts/package.mjs` | GitHub Pages publicaba la parcial, con instrucciones de cuentas de demostración. ZIP de la parcial por script. | Documentar ejecución conjunta, despliegue primario Cloudflare/Render/Supabase y empaquetado por repositorio. |

## Alcance existente por requisito

| Estado inicial | Requisitos | Alcance observado |
| --- | --- | --- |
| Interfaz operativa sobre datos de navegador | RF-01–RF-05 | Catálogo, filtros, detalle, categorías, ofertas, inicio, navegación, contenido y video. |
| Reglas simuladas | RF-06–RF-12 | Registro, autenticación, perfil, carrito, autocompletado, simulación de éxito y rechazo. |
| Administración simulada | RF-13–RF-18 | CRUD, órdenes, resúmenes, historial, reportes y comprobación de rol en cliente. |
| Persistencia simulada | RF-19–RF-20 | Registro local de contacto, respaldo de JSON y normalización de datos de navegador. |

Las credenciales antiguas eran datos explícitos de demostración de la entrega parcial. Los cambios de base de datos solo importan el catálogo y sus categorías. Los commits históricos permanecen disponibles para trazabilidad.

## Plan de implementación

1. Consolidar el modelo PostgreSQL e importar la semilla de catálogo con Flyway.
2. Preparar Spring Boot, JPA, seguridad JWT, panel de administración y contratos REST.
3. Acoplar la tienda React mediante Fetch y conservar la apariencia. Adaptar la gestión de catálogo, cuenta, carrito, compra y panel.
4. Verificar seguridad e inventario con PostgreSQL aislado y ejecutar Jasmine/Karma para DOM, flujos y fallos de red. Revisar la compilación en tamaños de escritorio y móvil.
5. Preparar Docker, Render, Supabase y Cloudflare Pages. Registrar los pasos que dependen de acceso externo.
6. Actualizar ERS, manual, contratos, cobertura, matriz y guía de defensa. Entregar ZIP independientes.
