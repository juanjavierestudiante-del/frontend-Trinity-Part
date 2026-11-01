# Trinity Party — Frontend

Tienda pública y panel administrativo en React 19, React Router DOM 7, Vite 8 y Tailwind CSS 3. Mezcla TypeScript/TSX con JavaScript/JSX; React Query 5 para consultas y Zustand para la sesión (auth unificada).

Revisión: 2026-10-31, código local incluidos cambios sin commit.

## Desarrollo

Desde `frontend/`, instalar dependencias con `npm install` y configurar `VITE_API_URL` con la base del backend NestJS **sin** prefijo `/api` (ejemplo local: `http://localhost:3000`). Ver `.env.example`. No hay proxy Vite configurado; el origen del frontend en dev es `http://localhost:5173`.

```bash
npm run dev         # Vite, puerto predeterminado 5173
npm run type-check  # tsc --noEmit
npm run lint        # eslint .
npm run build       # tsc --noEmit && vite build
npm run preview     # vista local del build
npm run test:e2e    # Playwright (Vite en 127.0.0.1:5175)
```

## Flags de funcionalidad

`src/config/features.ts` compara contra el literal `'true'`; ausente o cualquier otro valor equivale a `false`.

- `VITE_FEATURE_CATALOGO`: catálogo, filtro por categoría y destacados de la Home.
- `VITE_FEATURE_CARRITO`: carrito, checkout y confirmación.
- `VITE_FEATURE_COMPRA_PUBLICA`: CTA de compra del PDP. En `false` el botón muestra "Compra disponible próximamente" y queda deshabilitado; el precio, color, presentación y cantidad siguen visibles.

Contrato público: `GET /productos` responde `{ data, meta: { page, limit, total } }` y `GET /productos/:slug` responde `{ data }` con `variantes`, `presentaciones` y `listasPrecio`. Reglas de color neutro, lista de precios efectiva, stock, cantidad y redondeo en `AGENTS.md`.

## Funcionalidades

- Catálogo público paginado con búsqueda (desde 2 caracteres) y detalle con color, presentación y cantidad; precio por lista de precios y stock por variante.
- Total por línea con `Decimal`, redondeado hacia arriba a la décima (techo `0.10`).
- Login/registro, carrito autenticado, checkout con contacto, confirmación e historial propio.
- Admin de productos, categorías, variantes, imágenes, inventario y pedidos (pedidos e inventario: ADMIN o EMPLEADO).
- Axios `publicApi`/`adminApi`; hooks de carrito en `src/hooks/useCarrito.ts`.
- UI pública glass lilac, Bricolage Grotesque y DM Sans. Card admin usa variante solid donde se indica.

Las rutas de gestión admin usan AdminLayout y ProtectedRoute. La sesión usa access token JWT en memoria (`Authorization: Bearer`) y refresh por cookie httpOnly en `/auth/*`; ver `AGENTS.md`.

## Build y documentación

Docker compila con Node 22 Alpine y sirve mediante Nginx con fallback SPA. VITE_API_URL se incorpora en build, por lo que cambiarla requiere reconstrucción. No hay SSR/SSG configurado.

- [Instrucciones del módulo](AGENTS.md)
- [Arquitectura](../docs/architecture.md)
- [API](../docs/api.md)
- [UI](../docs/ui-guide.md)
- [SEO](../docs/seo.md)
- [Accesibilidad](../docs/accessibility.md)
- [Deployment](../docs/deployment.md)

Este directorio tiene repositorio Git propio y está ignorado por el repositorio padre.
