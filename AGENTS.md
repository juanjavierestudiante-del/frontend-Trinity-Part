# AGENTS.md — Frontend (Trinity Party)

## Propósito

SPA pública + panel de administración para la tienda Trinity Party. Sirve catálogo, producto individual, carrito, checkout, historial y admin de productos/categorías/inventario/pedidos.

Revisado el 2026-11-18 contra código local.

## Stack

- React 19 + TypeScript (migración en progreso: componentes públicos en `.jsx`, admin en `.tsx`)
- Vite 8 (config minimal, sin proxy ni path aliases)
- Tailwind CSS 3 (colores custom: primary purple, secondary pink)
- TanStack React Query 5 (retry: 1, refetchOnWindowFocus: false)
- Zustand (sesión única para tienda y admin)
- React Router DOM v7 (BrowserRouter)
- Axios (`publicApi` y `adminApi`)

## Estructura

```text
src/
├── components/
│   ├── admin/         # Componentes panel admin (.tsx)
│   ├── catalogo/      # Catálogo público (.tsx)
│   ├── home/          # Secciones homepage (.jsx/.tsx)
│   ├── layout/        # Navbar, Footer, Container (.jsx)
│   ├── producto/      # Detalle producto (.tsx; galería aún .jsx)
│   ├── seo/           # Seo.tsx (title/meta y JSON-LD donde se usa)
│   ├── tienda/        # Carrito (.jsx)
│   └── ui/            # Componentes reutilizables (Alert, Button, Card, Modal, Table, etc.)
├── config/            # features.ts (flags de funcionalidad)
├── hooks/
│   ├── useCatalogo.ts           # Queries catálogo público
│   ├── useCarrito.ts            # Carrito, contador y mutaciones React Query
│   └── admin/                   # Hooks admin (CRUD productos, categorías, variantes, imágenes, inventario, pedidos)
├── pages/             # Páginas/rutas
├── services/
│   ├── axios.ts       # Cliente Axios con cookies/credentials
│   ├── axios.admin.ts # Reexport del mismo cliente para servicios admin
│   ├── admin/         # Servicios admin (productos, categorías, variantes, imágenes, inventario, pedidos, entregas)
│   └── public/        # Servicios públicos (catálogo, carrito/pedidos, auth)
├── store/             # Zustand auth store (tienda y admin)
├── types/             # catalogo.types.ts, api.types.ts
└── utils/             # dinero.ts (Decimal), apiError.ts, cloudinary.ts, pedidos.ts
```

## Variables de entorno

| Variable | Uso | Descripción |
|----------|-----|-------------|
| `VITE_API_URL` | `services/axios.ts`, `services/axios.admin.ts` | URL base del backend API NestJS. En local, `http://localhost:3000` (sin `/api`); en producción Render Static Site, `/api` con el Rewrite `/api/*`. |
| `VITE_FEATURE_CARRITO` | `config/features.ts` | `'true'` habilita `/carrito` y `/checkout`; en cualquier otro valor se muestran `EmptyFeature`. |
| `VITE_FEATURE_CATALOGO` | `config/features.ts` | `'true'` habilita `/catalogo`, `/categoria/:slug` y la sección de destacados de la Home. |
| `VITE_FEATURE_COMPRA_PUBLICA` | `config/features.ts` | `'true'` habilita el CTA de compra del PDP; en `false` el botón muestra "Compra disponible próximamente" y queda deshabilitado (los selectores y el precio siguen visibles). |
| `VITE_GOOGLE_CLIENT_ID` | `components/ui/GoogleButton/GoogleButton.jsx` | Client ID de Google. El botón está montado en `/login` y `/registro` y llama a `POST /auth/google`; si falta, el botón no se renderiza. |
| `VITE_MARKETPLACE_AGENT_URL` | `services/admin/marketplaceAgent.api.ts` | URL del agente Marketplace; por defecto `http://127.0.0.1:3031`. Documentada en `.env.example`. |

`.env.example` documenta las variables esperadas, incluida `VITE_MARKETPLACE_AGENT_URL`. Los flags se comparan contra el literal `'true'`; ausente o cualquier otro valor equivale a `false`. El origen del frontend en dev es siempre `http://localhost:5173`. El Dockerfile incorpora `VITE_API_URL`, los flags públicos y `VITE_MARKETPLACE_AGENT_URL` como build args.

## Autenticación

### Sesión (Zustand + JWT Bearer + refresh cookie)
- `auth.store.ts` gestiona `user`, `accessToken` (solo en memoria, sin persistencia) e `isLoading` para todos los roles.
- Access token JWT de corta duración (la expiración la define el backend) se envía en `Authorization: Bearer` vía interceptor de request en `services/axios.ts`.
- Según el contrato del backend, el refresh token es una cookie httpOnly `refresh_token` (path `/auth`); el frontend **no la lee**. Las instancias usan `withCredentials`, pero el navegador solo adjunta la cookie en rutas `/auth/*`.
- `useAuthStore.initialize()` (invocado desde `App.tsx`) llama a `POST /auth/refresh` al arrancar para restaurar sesión; no se lee cookie ni localStorage.
- Un 401 fuera de `/auth/*` intenta **un** refresh y reintenta la petición original; si el refresh falla, se limpia la sesión. Login/refresh no disparan otro refresh.
- Login y logout actualizan el único store; no hay redirección global por 401.
- Hay un **único login** en `/login` para CLIENTE, ADMIN y EMPLEADO. Tras autenticar se redirige por rol: ADMIN → `/admin/dashboard`, EMPLEADO → `/admin/pedidos`, resto → `/perfil`. `/admin/login` solo redirige a `/login`.
- Login con Google (`GoogleButton`) montado en `/login` y `/registro`: envía el ID token a `POST /auth/google`, reutiliza `googleLogin` del store y redirige igual que el login por rol; las cuentas nuevas sin teléfono pasan por `/completar-cuenta` (`PATCH /auth/profile`).

### Instancias Axios
- `publicApi` y `adminApi` usan `withCredentials` (necesario para la cookie de refresh en `/auth/*`) y comparten el interceptor de sesión.

## Rutas principales

| Ruta | Componente | Notas |
|------|-----------|-------|
| `/` | Home | Destacados visibles solo con `VITE_FEATURE_CATALOGO='true'`. |
| `/catalogo` | PaginaCatalogo | Catálogo público; `EmptyFeature` si el flag está desactivado. |
| `/categoria/:slug` | PaginaCatalogo | Filtrado por categoría; mismo gate que `/catalogo`. |
| `/productos/:slug` | PaginaProducto | Detalle producto. |
| `/carrito` | Carrito | Gate por `VITE_FEATURE_CARRITO`. |
| `/checkout` | Checkout | Contacto y creación de pedido; gate por carrito. |
| `/checkout/confirmacion` | Confirmacion | Resultado por estado de navegación; gate por carrito. |
| `/completar-cuenta` | CompletarCuenta | Completar teléfono. |
| `/perfil` | Perfil | Cuenta e historial propio. |
| `/login`, `/registro` | Login, Registro | Auth única para tienda y admin; redirección por rol. |
| `/nosotros`, `/contactos` | Nosotros, Contacto | Información. |
| `/admin/login` | — | Redirige a `/login`. |
| `/admin/unauthorized` | UnauthorizedPage | Dentro de AdminLayout y fuera de ProtectedRoute. |
| `/admin` | AdminIndexRedirect | ADMIN → `/admin/dashboard`; EMPLEADO → `/admin/pedidos`. |
| `/admin/dashboard` | DashboardPage | Solo ADMIN. |
| `/admin/productos` | ProductosPage | Solo ADMIN. |
| `/admin/productos/nuevo` | ProductoFormPage | Solo ADMIN. |
| `/admin/productos/:id` | ProductoDetallePage | Solo ADMIN. |
| `/admin/productos/:id/editar` | ProductoDetallePage | Solo ADMIN. |
| `/admin/categorias` | CategoriasPage | ADMIN o EMPLEADO; lectura para EMPLEADO. |
| `/admin/categorias/nueva` | CategoriaFormPage | Solo ADMIN. |
| `/admin/categorias/:id/editar` | CategoriaFormPage | Solo ADMIN. |
| `/admin/marcas` | MarcasPage | ADMIN o EMPLEADO; lectura para EMPLEADO. |
| `/admin/atributos` | AtributosPage | ADMIN o EMPLEADO; lectura para EMPLEADO. |
| `/admin/entregas` | EntregasPage | ADMIN o EMPLEADO; lectura para EMPLEADO. |
| `/admin/inventario` | InventarioPage | ADMIN o EMPLEADO. |
| `/admin/pedidos` | PedidosPage | ADMIN o EMPLEADO. |

**Rutas legacy** (sin AdminLayout) — **YA NO EXISTEN** en `App.tsx`. Todas las rutas admin
de gestión están dentro de `AdminLayout` + `ProtectedRoute`; `/admin/unauthorized` queda fuera. No hay login de admin separado: se usa `/login` y los permisos se aplican en el guard y en la API.

## Contrato público del catálogo y producto

Ambos endpoints responden con envoltura `{ data: ... }`; el listado añade `meta`.

### Listado — `GET /productos`

- Filtros: `categoria` (slug), `busqueda` (mínimo 2 caracteres), `page`, `limit` (la Home pide `limit=50`).
- Respuesta: `{ data: ProductoPublicoListado[], meta: { page, limit, total } }`.
- `ProductoPublicoListado`: `idProducto`, `slug`, `nombre`, `descripcionCorta`, `destacado`, `rating`, `categoria`, `imagenes`, `presentaciones`, `precioComercialDesde`, `precioUnitarioDesde`. La tarjeta muestra `precioComercialDesde` (mínimo de compra real: paquete en `PACK`, total mínimo en `TIER`/`UNIT`) y usa `precioUnitarioDesde` solo como fallback legacy.
- La UI calcula `totalPages = ceil(meta.total / meta.limit)` y muestra `meta.total` productos; no infiere páginas del largo de `data`.

### Detalle — `GET /productos/:slug`

- Respuesta: `{ data: ProductoPublicoDetalle }`; el service tolera también el objeto sin envoltura.
- Extiende el listado con `descripcion`, `variantes` y `listasPrecio`.

### Reglas de presentación

- `presentaciones` define `minimo`, `salto` y `unidadesReferencia` de cada presentación vendible. La cantidad se normaliza hacia arriba al múltiplo de `salto`, nunca por debajo de `minimo`, y se limita al máximo comprable (`floor(stock / salto) * salto`).
- `variantes[].valor === null` representa color neutro: se muestra "Presentación única" y no se renderiza el selector de color. La variante inicial es la primera con stock (`obtenerVarianteInicial`).
- La lista de precios efectiva es la de la variante seleccionada (`idListaPrecio`) si existe; si no, la `esPrincipal`; si no, la primera. La UI muestra "Lista de precios: <nombre>" y el precio de la presentación en esa lista.
- Las imágenes de la variante reemplazan a las del producto en la galería cuando la variante tiene alguna; si no, se usan las del producto.
- El total de línea usa `Decimal` y redondea **hacia arriba** a un decimal (`calcularTotalLinea`), con techo de redondeo `0.10` por línea: `1.13 × 6 = 6.78 → 6.80`. Para `PACK` la función recibe el precio comercial y la presentación: `(cantidad / unidadesReferencia) × precioComercial`; para el resto, `cantidad × precioComercial`.
- **Precio comercial como fuente de verdad:** el backend devuelve `precioComercial` (y `precioComercialPrincipal` en presentaciones admin). La UI debe usar `precioComercial` para mostrar precios y calcular totales/JSON-LD/compartir; `precioUnitario` es solo referencia derivada. Los fallbacks con `calcularPrecioComercial(precioUnitario, presentacion)` existen para fixtures/legacy, no para flujos nuevos.
- `obtenerPrecioUnitarioEquivalente` ya **no rechaza** precios no representables: solo calcula la referencia unitaria a 4 decimales (`8 / 12 → 0.6667`). Los editores `PresentacionEditor`, `PreciosListaEditor` y `EstadoFichaPanel` envían `precioComercial`, no precio unitario.
- Carrito y pedidos: `ItemCarrito` y `PedidoItemDto` incluyen `precioComercial` (y `unidadesReferencia` en pedido). `useCarrito` actualiza optimista con `precioComercial` + `presentacion`; `ItemPedidoRow` muestra el comercial en pedidos nuevos y cae al `precioUnitario` en históricos (`precioComercial`/`unidadesReferencia` nulos).
- `precio.disponible === false` o `precioUnitario === null` bloquea cantidad y CTA con el mensaje "No disponible para este color".
- El CTA prioriza motivos en este orden: "Elige un color", "Agotado", "No disponible para este color", "Elige una presentación", "Stock insuficiente para esta presentación". Sin motivo, con `VITE_FEATURE_COMPRA_PUBLICA=false` muestra "Compra disponible próximamente"; con el flag activo, "Agregar al carrito".
- El CTA visible se renderiza una sola vez: el bloque móvil decide entre CTA y `details` según `matchMedia`, y el de escritorio queda oculto por breakpoint. Los e2e fijan el viewport y usan locators acotados (`aside`, regiones) porque ambos bloques comparten DOM.

## SEO y Accesibilidad (tienda pública)

- **SEO:** `index.html` (meta/OG/Twitter/canonical), `public/robots.txt`, `public/sitemap.xml`
  y el componente `components/seo/Seo.tsx` (title/meta description y JSON-LD en catálogo y producto).
  - `Product` en `PaginaProducto.tsx`, `ItemList` en `PaginaCatalogo.tsx`.
  - **Limitación:** SPA sin SSR → SEO dinámico no garantizado para crawlers estáticos
    (ver `docs/seo.md`).
- **Accesibilidad (WCAG 2.2):** mejoras aplicadas en `Navbar`, `Footer`, `ProductoCard`,
  `BuscadorProductos`, `Carousel` (aria-live manual, roles de carrusel), `focus-visible`
  global y `prefers-reduced-motion` (ver `docs/accesibilidad.md`).
- **Diseño:** estética "glass lilac"; tipografía Bricolage Grotesque (display) + DM Sans (body)
  (ver `docs/ui.md`).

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
npm run test:e2e     # Playwright (arranca Vite en 127.0.0.1:5175)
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

- Evitar exportar helpers de lógica pura desde archivos de componentes cuando eso infrinja `react-refresh/only-export-components`. Ubicar los helpers reutilizados en archivos separados apropiados, como `src/components/producto/seleccionProducto.utils.ts`; no moverlos sin necesidad.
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

1. Migrar los 6 specs e2e legacy (`admin-entregas`, `admin-inventario-base`, `admin-pedidos-logistica`, `admin-responsive`, `navbar-auto-hide`, `perfil-profesional`) de `**/api/**` al origen real (`http://localhost:3000/**`) y al contrato actual. `catalogo-publico`, `home-loading-skeleton`, `carrito.optimizations`, `checkout-logistica`, `pricing-public` y `confirmacion-pedido` ya usan el origen real.
2. Activar `VITE_FEATURE_COMPRA_PUBLICA` cuando carrito y checkout estén listos en producción; hoy el PDP muestra el CTA bloqueado.
3. Confirmar si el menú de categorías debe seguir duplicado (aside escritorio + `<details>` móvil) en `/catalogo`; hoy ambos se montan pero solo uno es visible por breakpoint.
4. Antes del deploy: borrar `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `USERNAME`, `PASSWORD` y `USER_ADMIN_*` de los `.env` del frontend y del backend; desactivar el usuario 5 en dev2; rotar la contraseña de `neondb_owner`; borrar los `.env.*.bak`.

## Inconsistencias conocidas

- Código mixto JS/TS — la migración no está completa.
- `App.css` está vacío; estilos en Tailwind e `index.css`.
- Carrito y contador usan claves distintas; invalidar `[carrito, id]` no alcanza `[carrito, count, id]`. Pendiente de código.
- `getMarcas` (selects de variantes) limita a 50 marcas hasta que exista `GET /admin/marcas/opciones`.
- Este módulo tiene Git propio y está ignorado por el padre.
