# Arquitectura

La aplicación es una SPA de React 19 construida con Vite. Se organiza por capas de presentación, estado remoto, acceso a API y dominio. No usa SSR, SSG, path aliases, proxy de desarrollo ni un framework de componentes externo.

## Vista general

```text
main.tsx
└── QueryClientProvider
    └── App.tsx
        ├── Bootstrap de sesión (Zustand)
        └── BrowserRouter
            ├── PublicLayout
            │   └── páginas públicas
            └── ProtectedRoute + AdminLayout
                └── páginas administrativas
```

`src/main.tsx` crea el `QueryClient` con `retry: 1` y `refetchOnWindowFocus: false`. También importa `index.css` y monta `App` dentro de `StrictMode`.

`src/App.tsx`:

1. Ejecuta `useAuthStore.initialize()` una vez al montar.
2. Mientras `isLoading` es `true`, muestra un loader de página completa.
3. Carga las páginas con `lazy()` y las envuelve en `Suspense` y `ErrorBoundary`.
4. Define las rutas públicas y administrativas.

## Capas

| Capa | Ubicación | Responsabilidad |
|---|---|---|
| Páginas | `src/pages/` | Composición de vistas, carga de datos y flujos de usuario. |
| Componentes | `src/components/` | UI reutilizable, secciones y formularios. |
| Hooks de datos | `src/hooks/` | Queries y mutaciones de React Query, claves de caché e invalidaciones. |
| Servicios | `src/services/` | Llamadas HTTP con Axios y contratos de entrada/salida. |
| Estado global | `src/store/` | Sesión, usuario y token de acceso. |
| Tipos | `src/types/` | Tipos de catálogo y errores de API. |
| Utilidades | `src/utils/` | Dinero, errores, Cloudinary y nombres de pedidos. |
| Configuración | `src/config/` | Flags de funcionalidad. |

Las importaciones usan rutas relativas. No hay alias como `@/`.

## Rutas

Todas las rutas públicas comparten `PublicLayout`, que incluye `Navbar`, `Footer`, un enlace de salto a `#main-content` y el `<main>` principal.

### Públicas

| Ruta | Componente | Notas |
|---|---|---|
| `/` | `Home` | Hero, categorías, destacados si el catálogo está activo y promociones. |
| `/catalogo` | `PaginaCatalogo` | Listado paginado y búsqueda. |
| `/categoria/:slug` | `PaginaCatalogo` | Listado filtrado por categoría. |
| `/productos/:slug` | `PaginaProducto` | Detalle de producto. |
| `/carrito` | `Carrito` | Requiere `featureCarrito`; si está desactivado muestra `EmptyFeature`. |
| `/contactos` | `Contacto` | Información de contacto. |
| `/nosotros` | `Nosotros` | Información institucional. |
| `/login` | `Login` | Login único para CLIENTE, ADMIN y EMPLEADO. |
| `/registro` | `Registro` | Registro de clientes. |
| `/completar-cuenta` | `CompletarCuenta` | Completar teléfono tras un alta externa. |
| `/perfil` | `Perfil` | Datos de cuenta e historial de pedidos. |
| `/checkout` | `Checkout` | Requiere `featureCarrito`; si está desactivado muestra `EmptyFeature`. |
| `/checkout/confirmacion/:idPedido` | `Confirmacion` | Requiere `featureCarrito`; carga el pedido con `GET /pedidos/:idPedido`. |
| `*` | `NotFound` | Página no encontrada. |

`/catalogo` y `/categoria/:slug` no están envueltos en una ruta condicional, pero `PaginaCatalogo` comprueba `featureCatalogo` al inicio y muestra `EmptyFeature` si el flag no está activo. La Home también oculta los productos destacados en ese caso.

### Administrativas

| Ruta | Roles | Componente |
|---|---|---|
| `/admin/login` | Público | Redirige a `/login`. |
| `/admin/unauthorized` | Sin guard, dentro de `AdminLayout` | `UnauthorizedPage`. |
| `/admin` | ADMIN, EMPLEADO | Redirige al índice según el rol. |
| `/admin/dashboard` | ADMIN | `DashboardPage`. |
| `/admin/productos` | ADMIN | `ProductosPage`. |
| `/admin/productos/nuevo` | ADMIN | `ProductoFormPage`. |
| `/admin/productos/:id` | ADMIN | `ProductoDetallePage`. |
| `/admin/productos/:id/editar` | ADMIN | `ProductoDetallePage`. |
| `/admin/imagenes` | ADMIN | `ImagenesPage`; galería de cobertura y carga de imágenes de productos y variantes. |
| `/admin/categorias` | ADMIN, EMPLEADO | `CategoriasPage`; el empleado ve la UI en modo lectura. |
| `/admin/categorias/nueva` | ADMIN | `CategoriaFormPage`. |
| `/admin/categorias/:id/editar` | ADMIN | `CategoriaFormPage`. |
| `/admin/marcas` | ADMIN, EMPLEADO | `MarcasPage`; lectura para empleados. |
| `/admin/atributos` | ADMIN, EMPLEADO | `AtributosPage`; lectura para empleados. |
| `/admin/entregas` | ADMIN, EMPLEADO | `EntregasPage`; lectura para empleados. |
| `/admin/inventario` | ADMIN, EMPLEADO | `InventarioPage`. |
| `/admin/pedidos` | ADMIN, EMPLEADO | `PedidosPage`. |
| `/admin/*` | ADMIN, EMPLEADO | `NotFound` con variante admin. |

El layout `/admin` exige `ADMIN` o `EMPLEADO`. Cada ruta interna vuelve a declarar sus roles permitidos. Si un usuario autenticado no tiene el rol requerido, `ProtectedRoute` lo redirige a `/admin/unauthorized`. Si no hay sesión, lo redirige a `/login`.

`AdminIndexRedirect` envía a `EMPLEADO` a `/admin/pedidos` y a los demás roles a `dashboard`.

## Autenticación

La sesión se gestiona en `src/store/auth.store.ts` con Zustand.

- `user`: datos públicos del usuario.
- `accessToken`: JWT en memoria. No se persiste en `localStorage`.
- `isAuthenticated`: indica si hay sesión.
- `isLoading`: controla el bootstrap inicial.

Flujo:

1. `initialize()` limpia claves legacy (`admin_token`, `admin_usuario` y `party-store-current-user`) y llama a `POST /auth/refresh`.
2. Si el refresh responde, guarda `usuario` y `accessToken`.
3. Si falla, deja la sesión vacía y marca `isLoading` como `false`.
4. La promesa de inicialización se reutiliza para evitar llamadas duplicadas.

El token se envía en `Authorization: Bearer` mediante un interceptor de request en `src/services/axios.ts`.

El refresh token vive en una cookie httpOnly `refresh_token` con path `/auth`. El frontend no lee esa cookie. Las instancias Axios usan `withCredentials: true`, pero el navegador solo adjunta la cookie en rutas `/auth/*`.

Cuando una petición fuera de `/auth/*` responde 401:

1. Se intenta un único refresh compartido.
2. Si el refresh devuelve un token, se reintenta la petición original una sola vez.
3. Si el refresh falla o la petición reintentada vuelve a fallar, se limpia la sesión.

Las rutas de login y refresh no disparan el mecanismo de reintento.

Tras el login, la redirección depende del rol:

- `ADMIN` → `/admin/dashboard`
- `EMPLEADO` → `/admin/pedidos`
- Cualquier otro rol → `/perfil`

## Datos remotos con React Query

Los componentes no llaman a Axios directamente. La cadena es:

```text
página/componente → hook de React Query → servicio API → publicApi/adminApi → backend
```

### Claves de consulta públicas

| Clave | Uso |
|---|---|
| `['categorias']` | Árbol de categorías. |
| `['productos', filtros]` | Listado público con filtros y paginación. |
| `['producto', slug]` | Detalle público por slug. |
| `['carrito', idUsuario]` | Carrito del usuario. |
| `['carrito', 'count', idUsuario]` | Contador liviano del Navbar. |
| `['entrega', 'puntos']` | Puntos de entrega del checkout. |
| `['entrega', 'configuracion']` | Configuración pública de delivery. |
| `['pedido', idPedido]` | Detalle del pedido propio en la confirmación. |

Las claves del carrito incluyen `idUsuario` para evitar mostrar datos cacheados de otra sesión. El contador y el carrito usan claves distintas; por eso las mutaciones deben invalidar ambas.

### Claves de consulta administrativas

Todas llevan el prefijo `['admin', ...]`:

| Clave | Uso |
|---|---|
| `['admin', 'productos', params]` | Listado de productos. |
| `['admin', 'producto', id]` | Detalle de producto. |
| `['admin', 'producto', idProducto, 'atributos']` | Atributos del producto. |
| `['admin', 'categorias']` | Árbol de categorías. |
| `['admin', 'categoria', id]` | Categoría individual. |
| `['admin', 'marcas-admin', page]` | Marcas paginadas. |
| `['admin', 'marcas']` | Marcas para selects. |
| `['admin', 'unidades']` | Unidades de medida. |
| `['admin', 'atributos-admin', page, limit]` | Atributos paginados. |
| `['admin', 'atributos-admin', idAtributo, 'valores', page, limit]` | Valores de un atributo. |
| `['admin', 'variantes', idProducto]` | Variantes del producto. |
| `['admin', 'presentaciones', idProducto]` | Presentaciones del producto. |
| `['admin', 'listas-precio', idProducto]` | Listas de precios. |
| `['admin', 'lista-precio', idProducto, idListaPrecio, 'precios']` | Precios de una lista. |
| `['admin', 'inventario', { page }]` | Inventario paginado. |
| `['admin', 'inventario', 'alertas']` | Alertas de stock. |
| `['admin', 'inventario', 'historial', idVariante]` | Historial de movimientos. |
| `['admin', 'stock', idVariante]` | Stock de una variante. |
| `['admin', 'pedidos', page, estado]` | Pedidos paginados y filtrados. |
| `['admin', 'pedido', idPedido]` | Detalle de pedido. |
| `['admin', 'entregas', 'puntos', filtros]` | Puntos de entrega. |
| `['admin', 'entregas', 'configuracion']` | Configuración de delivery. |

Las mutaciones invalidan las claves afectadas en `onSuccess`. Algunas operaciones también invalidan datos relacionados, por ejemplo un cambio de producto invalida variantes, presentaciones, listas, atributos y stock.

## Carrito y checkout

`src/hooks/useCarrito.ts` centraliza el carrito y el contador.

- Las queries se habilitan solo con `featureCarrito` activo y `user.rol === 'CLIENTE'`.
- `useAgregarAlCarrito` actualiza el contador de forma optimista antes de la respuesta y revierte si falla; `PATCH` y `DELETE` actualizan carrito y contador localmente y los reconcilian con el carrito devuelto por el backend. Agregar solo anticipa el contador porque el `idDetalle` lo asigna el servidor.
- `useAgregarAlCarrito` exige `{ idVariante, idPresentacion, cantidad }`; `useActualizarCantidadCarrito` envía la cantidad absoluta por `PATCH`; `useEliminarDelCarrito` y `useVaciarCarrito` usan `DELETE`.
- La UI muestra color, presentación, `precioUnitario` y `totalLinea` tal como llegan; no recalcula importes.
- Los controles de cantidad respetan `salto`, `minimo` y `floor(stockActual / salto) * salto`; una línea con `disponible: false` o `stockSuficiente: false` bloquea el checkout.
- Un `404` al editar o eliminar invalida carrito y contador para resincronizar con el servidor.
- `useCrearPedido` invalida ambas queries porque el backend vacía el carrito.
- La confirmación usa `GET /pedidos/:idPedido` y los snapshots de la línea; sobrevive a recarga y distingue 404/403 con enlace al perfil.

## Catálogo y detalle de producto

El contrato público se define en `src/types/catalogo.types.ts` y se consume en `src/hooks/useCatalogo.ts`.

### Listado

`GET /productos` devuelve `{ data, meta }`. La UI calcula el total de páginas como `ceil(meta.total / meta.limit)` y no infiere páginas del largo de `data`.

Filtros admitidos:

- `categoria`: slug.
- `busqueda`: mínimo 2 caracteres.
- `page`.
- `limit`.

### Detalle

`GET /productos/:slug` devuelve `{ data }` o el objeto sin envoltura; el servicio tolera ambas formas.

El detalle incluye `variantes`, `presentaciones` y `listasPrecio`.

### Reglas de selección y precio

Las reglas están en `src/components/producto/seleccionProducto.utils.ts` y `src/pages/Producto/PaginaProducto.tsx`.

- Las presentaciones se ordenan por `principal`, luego `orden`, luego `idPresentacion`.
- La lista efectiva es la de la variante seleccionada (`idListaPrecio`) si existe; si no, la marcada `esPrincipal`; si no, la primera.
- El precio se busca por `idPresentacion` dentro de la lista efectiva.
- `variante.valor === null` representa color neutro. La UI muestra "Presentación única" y no renderiza selector de color.
- La variante inicial es la primera con stock; si ninguna tiene stock, la primera.
- La presentación inicial es la primera disponible en la lista efectiva; si ninguna está disponible, la primera.
- Las imágenes de la variante reemplazan a las del producto cuando la variante tiene alguna.
- `precio.disponible === false` o `precioUnitario === null` bloquea cantidad y compra.

### Cantidad y total

- `maximoComprable = floor(stock / salto) * salto`, con `salto` mínimo 1.
- `normalizarCantidad` redondea hacia arriba al múltiplo de `salto`, respeta `minimo` y limita al máximo comprable.
- Si el máximo válido es menor que el mínimo válido, la cantidad efectiva es 0.
- `calcularTotalLinea` usa Decimal.js y redondea hacia arriba a un decimal; luego formatea a dos decimales. Ejemplo: `1.13 × 6 = 6.78 → 6.80`.

### CTA de compra

El motivo se prioriza en este orden:

1. "Elige un color"
2. "Agotado"
3. "No disponible para este color"
4. "Elige una presentación"
5. "Stock insuficiente para esta presentación"

Sin motivo:

- `VITE_FEATURE_COMPRA_PUBLICA=false` → "Compra disponible próximamente", deshabilitado.
- `VITE_FEATURE_COMPRA_PUBLICA=true` → "Agregar al carrito". Al agregar, el CTA confirma "Agregado al carrito" durante ~2,4 s sin spinner ni bloqueo, y un `Toast` global muestra el enlace "Ver carrito". Si la petición falla, el contador se revierte y el `Toast` ofrece "Reintentar".

El bloque de compra se renderiza una vez en escritorio y otra en móvil. En móvil, el CTA y el bloque de opciones cambian de orden según `matchMedia`. Por eso las pruebas E2E acotan los locators a regiones o `aside`.

## Administración

Las páginas admin usan `AdminLayout`, un layout oscuro con sidebar, navegación, cierre de sesión y enlace de salto al contenido.

Cada área tiene su hook y su servicio:

| Área | Hook | Servicio |
|---|---|---|
| Productos | `useProductosAdmin.ts` | `producto.api.ts` |
| Categorías | `useCategoriasAdmin.ts` | `categoria.api.ts` |
| Marcas y unidades | `useMarcasAdmin.ts`, `useAuxiliares.ts` | `marca.api.ts`, `auxiliares.api.ts` |
| Atributos | `useAtributosAdmin.ts`, `useProductoAtributosAdmin.ts` | `atributoAdmin.api.ts`, `productoAtributo.api.ts` |
| Variantes | `useVariantes.ts` | `variante.api.ts` |
| Presentaciones | `usePresentacionesAdmin.ts` | `presentacion.api.ts` |
| Listas de precios | `useListasPrecioAdmin.ts` | `listaPrecio.api.ts` |
| Imágenes | `useImagenes.ts`, `useImageUpload.ts`, `useGaleriaImagenes.ts` | `imagen.api.ts`, `galeriaImagenes.api.ts` |
| Inventario | `useInventario.ts`, `useStockVariante.ts` | `inventario.api.ts`, `stockVariante.api.ts` |
| Pedidos | `usePedidosAdmin.ts` | `pedido.api.ts` |
| Entregas | `useEntregasAdmin.ts` | `entrega.api.ts` |
| Marketplace | `useMarketplaceProducto.ts` | `marketplaceAgent.api.ts` |

El detalle de producto organiza la edición en pestañas: información, imágenes, variantes, listas de precios, presentaciones, atributos, estado y Marketplace.

### Marketplace

`MarketplaceProductoTab` consume un agente HTTP externo, no el backend NestJS.

- URL base: `VITE_MARKETPLACE_AGENT_URL`. En desarrollo, si falta, se usa `http://127.0.0.1:3031`; en producción no hay fallback y la pestaña muestra un error de configuración.
- Endpoints: `/health`, `/marketplace/status`, `/marketplace/categories`, `/marketplace/preview` y `/marketplace/prepare`.
- `useMarketplaceProducto` arma el payload normalizado desde `useVariantesAdmin`, `useListasPrecioAdmin`, `usePreciosPresentacionAdmin`, `usePresentacionesAdmin` y `useProductoAtributosAdmin`; filtra elementos activos y no modifica el backend.
- Modos: producto completo o variante específica. El precio es el `precioUnitario` de la presentación principal en la lista requerida; si la variante no tiene precio en su lista, se bloquea y no se usa la lista principal.
- La descripción se puede editar en la vista previa. Una edición manual no se sobrescribe al refrescar; si la descripción automática cambia, se avisa y se puede regenerar. `prepare` envía la descripción final (máximo 9.000 caracteres).
- La vista previa devuelve `presentationName` y `unitsPerPresentation`; si hay varias unidades por presentación, se muestra una advertencia antes de preparar.
- El polling consulta cada 1 s en `preparing` y cada 2,5 s en `ready` hasta volver a `idle`, con tope de 10 minutos. El botón solo se habilita en `idle` o `error`.
- Las variantes preparadas se guardan en `sessionStorage` por producto con marca de tiempo; el aviso dice “ya preparada”, no “ya publicada”.
- La integración usa `fetch` propio y `AbortController`, no `publicApi` ni `adminApi`.

## Errores

- `ErrorBoundary` captura errores de renderizado en el árbol de la aplicación.
- `mensajeErrorApi` transforma errores de Axios en mensajes legibles:
  - 429 → mensaje de demasiados intentos.
  - `message` string → se muestra.
  - `message` array → se une con puntos.
  - `error` string → se muestra como respaldo.
- Los formularios y páginas admin muestran `Alert` o mensajes locales según el flujo.

## Restricciones y deuda técnica

- Código mixto JavaScript/TypeScript.
- No hay path aliases ni proxy de Vite.
- `App.css` está vacío; los estilos globales viven en `index.css` y Tailwind.
- Las respuestas admin no tienen una envoltura uniforme; cada servicio decide si devuelve `data` o `data.data`.
- El login con Google está montado en `/login` y `/registro`; requiere `VITE_GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_ID`, y el Dockerfile aún no incluye la variable del frontend como build arg.
- `VITE_MARKETPLACE_AGENT_URL` está documentada en `.env.example` y el Dockerfile la recibe como build arg.
- El Dockerfile incorpora `VITE_API_URL`, los flags públicos y `VITE_MARKETPLACE_AGENT_URL` como build args.
