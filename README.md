# VESPER

Tienda streetwear inspirada en anime, cine, música, videojuegos y cultura pop. Proyecto de **Desarrollo Fullstack II (DSY1104), Duoc UC**.

**Equipo de la entrega anterior**. Fernando, Enzo y Marcelo.

El frontend conserva la tienda original en React, Vite, Bootstrap 5 y React Router. El catálogo, los perfiles, el carrito de clientes, las compras y la administración se comunican con la API Spring Boot. PostgreSQL conserva los datos. El pago y el comprobante son simulaciones académicas.

## Ejecutar y probar

Requiere Node.js 22.12 o superior, un navegador compatible con Karma y el backend de VESPER ejecutándose para navegar la tienda.

```bash
npm ci
npm run dev
npm test
npm run build
npm run package
```

El proxy local de Vite envía `/api` a `http://127.0.0.1:8090`. Cambia ese destino con `VESPER_DEV_API_TARGET` si tu backend usa otro puerto. Jasmine y Karma prueban la interfaz con respuestas simuladas de la API y escriben cobertura HTML, LCOV y JSON en `coverage/`. `npm run package` genera `artifacts/vesper-frontend.zip`.

## Arquitectura y publicación

- **Tienda**. React en Cloudflare Pages. `functions/api/[[path]].js` reenvía las llamadas a la API usando `API_ORIGIN`.
- **API**. Spring Boot 3.5, Java 21 y Maven Wrapper en un proyecto independiente desplegado en Render Docker. [Backend](https://github.com/Go-tei/vesper-backend) · [Swagger](https://vesper-backend-53cp.onrender.com/swagger-ui/index.html)
- **Base de datos**. Esquema privado PostgreSQL gestionado por Flyway. Supabase aloja la base remota.
- **Sesión**. Access token en memoria y, para restaurar la sesión, una cookie de renovación HttpOnly.

[Arranque local y despliegue](docs/despliegue.md) · [ERS final](docs/ERS-v2.md) · [Cobertura de pruebas](docs/cobertura-testing.md) · [Defensa](docs/defensa-final.md) · [Matriz académica](docs/matriz-cumplimiento.md)
