# AGENTS.md — Frontend (Trinity Party)

## Propósito

SPA pública + panel de administración para la tienda Trinity Party. Sirve catálogo, producto individual, carrito, checkout, historial y admin de productos/categorías/inventario/pedidos.

Revisado el 2026-09-07 contra código local, incluidos cambios sin commit.

## Stack

- React 19 + TypeScript (migración en progreso: componentes públicos en `.jsx`, admin en `.tsx`)
- Vite 8 (config minimal, sin proxy ni path aliases)
- Tailwind CSS 3 (colores custom: primary purple, secondary pink)
- TanStack React Query 5 (retry: 1, refetchOnWindowFocus: false)
- Zustand (solo auth admin)
- React Router DOM v7 (BrowserRouter)
- Axios (dos instancias separadas)

## Estructura

```
src/
├── components/
│   ├── admin/         # Componentes panel admin (.tsx)
│   ├── catalogo/      # Catálogo público (.tsx)
│   ├── home/          # Secciones homepage (.jsx/.tsx)
│   ├── layout/        # Navbar, Footer, Container (.jsx)
│   ├── producto/      # Detalle producto (.jsx/.tsx)
│   ├── seo/           # Seo.tsx (title/meta/JSON-LD por ruta)
│   ├── tienda/        # Carrito (.jsx)
│   └── ui/            # Componentes reutilizables (Alert, Button, Card, Modal, Table, etc.)
├── data/              # products.js (LEGACY/NO USADO — dataset hardcodeado sin importar)
├── hooks/
│   ├── useCatalogo.ts           # Queries catálogo público
│   ├── useCarrito.ts            # Carrito, contador y mutaciones React Query
│   └── admin/                   # Hooks admin (CRUD productos, categorías, variantes, imágenes, inventario, pedidos)
├── pages/             # Páginas/rutas
├── services/
│   ├── axios.ts       # Cliente Axios con cookies/credentials
│   ├── axios.admin.ts # Reexport del mismo cliente para servicios admin
│   ├── admin/         # Servicios admin (auth, productos, categorías, variantes, imágenes, inventario, pedidos)
│   └── public/        # Servicios públicos (catálogo, carrito/pedidos, auth)
├── store/             # Zustand auth store (admin)
└── types/             # catalogo.types.ts
```

## Variables de entorno

| Variable | Uso | Descripción |
|----------|-----|-------------|
| `VITE_API_URL` | `services/axios.ts`, `services/axios.admin.ts` | URL base del backend API NestJS, **sin** prefijo `/api` (ej. `http://localhost:3000`) |

`.env.example` documenta las variables esperadas. El origen del frontend en dev es siempre `http://localhost:5173`.

## Autenticación

### Sesión (Zustand + JWT Bearer + refresh cookie)
- `auth.store.ts` gestiona `user`, `accessToken` (solo en memoria, sin persistencia) e `isLoading` para todos los roles.
- Access token JWT (15 min) se envía en `Authorization: Bearer` vía interceptor de request en `services/axios.ts`.
- Refresh token: cookie httpOnly `refresh_token` (path `/auth`); el frontend **no la lee**. Solo se usa `withCredentials` en llamadas a `/auth/*`.
- `App.tsx` llama a `POST /auth/refresh` al arrancar para restaurar sesión; no se lee cookie ni localStorage.
- Un 401 fuera de `/auth/*` intenta **un** refresh y reintenta la petición original; si el refresh falla, se limpia la sesión. Login/refresh no disparan otro refresh.
- Login y logout actualizan el único store; no hay redirección global por 401.

### Instancias Axios
- `publicApi` y `adminApi` usan `withCredentials` (necesario para la cookie de refresh en `/auth/*`) y comparten el interceptor de sesión.

## Rutas principales

| Ruta | Componente | Notas |
|------|-----------|-------|
| `/` | Home | |
| `/catalogo` | PaginaCatalogo | Catálogo público |
| `/categoria/:slug` | PaginaCatalogo | Filtrado por categoría |
| `/productos/:slug` | PaginaProducto | Detalle producto |
| `/carrito` | Carrito | |
| `/checkout` | Checkout | Contacto y creación de pedido |
| `/checkout/confirmacion` | Confirmacion | Resultado por estado de navegación |
| `/perfil` | Perfil | Cuenta e historial propio |
| `/login`, `/registro` | Login, Registro | Auth pública |
| `/nosotros`, `/contactos` | Nosotros, Contacto | Información |
| `/admin/unauthorized` | UnauthorizedPage | Fuera de ProtectedRoute |
| `/admin/pedidos` | PedidosPage | ADMIN o EMPLEADO |
| `/admin/login` | LoginPage | Fuera de ProtectedRoute |
| `/admin/dashboard` | DashboardPage | Protegido |
| `/admin/productos` | ProductosPage | Protegido |
| `/admin/categorias` | CategoriasPage | Protegido |
| `/admin/inventario` | InventarioPage | ADMIN o EMPLEADO |

**Rutas legacy** (sin AdminLayout) — **YA NO EXISTEN** en `App.tsx`. Todas las rutas admin
de gestión están dentro de `AdminLayout` + `ProtectedRoute`; login y unauthorized quedan fuera. `App.tsx` no pasa la prop roles al guard. El login admin tampoco filtra rol; los permisos se aplican en API.

## SEO y Accesibilidad (tienda pública)

- **SEO:** `index.html` (meta/OG/Twitter/canonical), `public/robots.txt`, `public/sitemap.xml`
  y el componente `components/seo/Seo.tsx` (title/meta description/JSON-LD por ruta).
  - `Product` en `PaginaProducto.tsx`, `ItemList` en `PaginaCatalogo.tsx`.
  - **Limitación:** SPA sin SSR → SEO dinámico no garantizado para crawlers estáticos
    (ver `../docs/seo.md`).
- **Accesibilidad (WCAG 2.2):** mejoras aplicadas en `Navbar`, `Footer`, `ProductoCard`,
  `BuscadorProductos`, `Carousel` (aria-live manual, roles de carrusel), `focus-visible`
  global y `prefers-reduced-motion` (ver `../docs/accessibility.md`).
- **Diseño:** estética "glass lilac"; tipografía Bricolage Grotesque (display) + DM Sans (body)
  (ver `../docs/ui-guide.md`).

## Convenciones

- **Components:** Un componente por archivo. Admin en `.tsx`, públicos pueden ser `.jsx`.
- **Services:** Una instancia Axios por contexto (`publicApi`, `adminApi`). No importar axios directamente.
- **Hooks:** Separados por dominio (`useCatalogo.ts`, `admin/useProductosAdmin.ts`, etc.).
- **Query keys:** Prefijo `['admin', ...]` para admin, sin prefijo para público.
- **Mutations:** Siempre invalidar queries relacionadas con `invalidateQueries()` en `onSuccess`.
- **Tailwind:** Usar clases del theme custom (colors: primary, secondary, background, surface, ink, muted).

## Comandos

```bash
npm run dev          # Desarrollo (puerto 5173)
npm run build        # tsc --noEmit && vite build
npm run lint         # ESLint
npm run type-check   # tsc --noEmit
```

## Frontend quality gate

- Antes de cerrar cambios en el frontend, ejecutar desde este directorio `npm run lint` y `npm run build`. El baseline de lint es **0 errores y 0 warnings**; no aceptar nuevos diagnósticos como deuda técnica.
- Ejecutar tests focales relacionados cuando existan. No exigir suites E2E generales inestables si no aportan señal al cambio.
- Ejecutar `git diff --check` cuando corresponda. Al entregar, indicar archivos modificados, comportamiento cambiado (si lo hubo), resultados de lint/build/diff, tests focales ejecutados y pruebas no ejecutadas con su motivo. Distinguir validación estática, automatizada y manual; compilar no equivale a validar el comportamiento.

## ESLint y tipos

- Mantener fuera del lint `.agents/`, `.gemini/`, `.opencode/` y `dist/`: no son código fuente de la SPA. `src/` y `tests/` sí deben seguir analizándose.
- Corregir la causa de los diagnósticos: no usar `eslint-disable` ni `eslint-disable-next-line` solo para ocultarlos, ni cambiar reglas para obtener artificialmente cero errores. No ejecutar `eslint --fix` globalmente sin revisar antes su alcance.
- Evitar `any` explícito salvo motivo excepcional documentado. Reutilizar tipos existentes y propagarlos desde service → hook/query → componente; preferir tipos de dominio antes de crear duplicados. No usar `as any` ni casts artificiales para satisfacer TypeScript o ESLint.
- Para datos externos realmente desconocidos, empezar con `unknown` y estrechar el tipo antes de acceder a propiedades. En errores HTTP, usar `isAxiosError<T>()` antes de leer `error.response.data`; reutilizar `src/types/api.types.ts` (`ApiErrorBody`) si el contrato coincide. Para estructuras adicionales, como `detalles` de inventario, definir un tipo específico pequeño con solo los campos utilizados, no una interfaz universal gigante.

## Estado React y datos actualizados

- Antes de usar `useEffect` + `setState` para copiar props o resultados de queries, distinguir entre estado derivado, formulario editable, reset por cambio de entidad y efecto externo real. Calcular durante render lo que pueda derivarse con seguridad; no eliminar todos los estados o effects por principio.
- Preservar borradores de formularios ante refetches irrelevantes de React Query. Reinicializar solo por identidad de entidad, configuración persistida relevante o evento explícito de edición/cancelación/guardado. Cuando encaje, separar contenedor de datos y formulario interno con una `key` de identidad estable; no hacer `setForm(...)` por un simple cambio de referencia del resultado.
- El mismo `idProducto` puede recibir nuevas variantes, stock, imágenes, pricing, estado u otros datos relacionados. Los effects, memos y cálculos deben depender de los datos que realmente usan. No añadir dependencias mecánicamente para silenciar `exhaustive-deps`: revisar primero la semántica y el riesgo de reset o loop.
- Preferir valores derivados a effects correctivos cuando sea seguro: en el PDP, `cantidadEfectiva` depende de la cantidad solicitada y el stock actual. Evaluar cada caso; no perder límites de stock ni cambios explícitos del usuario.

## Fast Refresh y alcance de cambios

- Evitar exportar helpers de lógica pura desde archivos de componentes cuando eso infrinja `react-refresh/only-export-components`. Ubicar los helpers reutilizados en archivos separados apropiados, como `src/components/producto/selectorAtributos.utils.ts`; no moverlos sin necesidad.
- Una corrección de lint debe ser mínima, preservar comportamiento y apoyarse en un test focal cuando exista; no convertirla automáticamente en refactor. No alterar UI, API, schema, contratos runtime, pricing, navegación, carrito, inventario o variantes salvo que se detecte un bug real dentro del alcance solicitado.

## Decisiones de producto que preservar

- El logo grande que sobresale del Navbar es intencional; no reducirlo ni tratarlo como overflow accidental.
- Pricing, stock y cantidad se expresan en **presentaciones vendibles**, no en unidades internas.
- Conservar el comportamiento del selector de atributo principal y variantes, incluidas sus combinaciones y visualizaciones.
- Los puntos públicos de entrega se piden con `limit=50` (máximo del backend); no paginar más allá de ese límite en la tienda.

## Restricciones

1. No importar axios directamente — usar `publicApi` o `adminApi` de `services/` (o crear instancias en `axios.ts`/`axios.admin.ts`).
2. No agregar comentarios al código a menos que se pida explícitamente.
3. Usar `auth.store.ts` para todos los flows que toquen la sesión activa.
4. Las rutas admin de gestión deben estar dentro de AdminLayout y ProtectedRoute; login y unauthorized son externas.
5. No inventar componentes o funcionalidades que no existan actualmente.

## Pendientes

1. Actualizar `tests/e2e/home-loading-skeleton.spec.ts`: intercepta `**/api/**`, pero la API ya no lleva prefijo `/api` (sus fixtures nunca aplican y el spec falla en baseline).
2. Unificar `CATALOGO_EN_MIGRACION` (hardcodeado en `PaginaCatalogo`) y `VITE_FEATURE_CATALOGO` en un solo flag en la Fase 5.
3. El menú de categorías no se monta en `/catalogo` mientras `CATALOGO_EN_MIGRACION` sea `true`: decidir si se muestra el árbol de categorías sin productos.

## Inconsistencias conocidas

- `data/products.js` es código muerto (dataset legacy, no se importa en ningún lugar).
- Código mixto JS/TS — la migración no está completa.
- `App.css` está vacío; estilos en Tailwind e `index.css`.
- Carrito y contador usan claves distintas; invalidar `[carrito, id]` no alcanza `[carrito, count, id]`. Pendiente de código.
- `getMarcas` (selects de variantes) limita a 50 marcas hasta que exista `GET /admin/marcas/opciones`.
- Este módulo tiene Git propio y está ignorado por el padre.
