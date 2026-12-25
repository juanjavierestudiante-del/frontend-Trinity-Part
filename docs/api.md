# API

Este documento describe los endpoints que consume el frontend. La fuente de verdad son los servicios de `src/services/`. No se inventan rutas ni campos que no aparezcan en el código.

## Clientes HTTP

| Cliente | Archivo | Base |
|---|---|---|
| `publicApi` | `src/services/axios.ts` | `import.meta.env.VITE_API_URL` |
| `adminApi` | `src/services/axios.admin.ts` | Reexporta `publicApi`. |

Ambos comparten:

- `withCredentials: true`;
- header `Content-Type: application/json`;
- interceptor que añade `Authorization: Bearer <accessToken>`;
- interceptor de respuesta con un único reintento tras 401 fuera de `/auth/*`.

No se debe importar `axios` directamente en componentes o servicios nuevos. Usa `publicApi` o `adminApi`.

## Autenticación

### Endpoints

| Método | Ruta | Uso |
|---|---|---|
| `POST` | `/auth/login` | Login con email y contraseña. |
| `POST` | `/auth/google` | Login con ID token de Google. |
| `POST` | `/auth/register` | Registro de cliente. |
| `POST` | `/auth/refresh` | Restaurar sesión con la cookie httpOnly. |
| `GET` | `/auth/me` | Obtener el usuario actual. |
| `POST` | `/auth/logout` | Cerrar sesión y limpiar la cookie. |
| `PATCH` | `/auth/profile` | Actualizar nombre, apellido y teléfono. |

`CompletarCuenta` reutiliza `PATCH /auth/profile` con `{ telefono }`; no existe
`PATCH /auth/complete-profile`. El login con Google usa `GoogleButton` en
`Login` y `Registro`: envía `{ credential }` a `POST /auth/google`, que devuelve
el mismo contrato de sesión. Las cuentas nuevas sin teléfono se redirigen a
`/completar-cuenta`.

### Contrato de sesión

`login`, `register`, `refresh` y `profile` se esperan con esta forma:

```json
{
  "usuario": {
    "id_usuario": 1,
    "nombre": "Nombre",
    "apellido": "Apellido",
    "email": "usuario@ejemplo.com",
    "telefono": "71234567",
    "avatarUrl": null,
    "rol": "CLIENTE",
    "estado": "Activo",
    "emailVerificado": true,
    "telefonoVerificado": true
  },
  "accessToken": "jwt"
}
```

`GET /auth/me` devuelve el objeto `UsuarioPublico` de forma plana (sin sobre `data`).
El backend todavía no expone `avatarUrl` en ese contrato.

### Renovación de sesión

- Según el contrato del backend, la cookie `refresh_token` es httpOnly y tiene path `/auth`.
- El frontend no lee ni escribe la cookie.
- `POST /auth/refresh` se llama al arrancar la aplicación.
- Un 401 en una ruta que no contiene `/auth/` provoca un refresh y un reintento.
- Si el refresh falla, se limpia la sesión.

## Envolturas de respuesta

El backend no usa una envoltura uniforme. Los servicios tampoco la normalizan de la misma manera.

### Servicios públicos

| Servicio | Devuelve |
|---|---|
| `getCategorias` | `data.data` si es array; si no, `[]`. |
| `getProductosPublicos` | `{ data, meta }`, con valores por defecto si faltan. |
| `getProductoPublicoPorSlug` | `data.data ?? data`. |
| `getCarrito` | `data` sin normalizar. |
| `getContadorCarrito` | `data`, con `{ count, unidades }`. |
| `agregarAlCarrito`, `actualizarCantidad` | `data` con el carrito completo. |
| `crearPedido` | `data` con el pedido creado. |
| `obtenerPedido` | `data` con el detalle del pedido. |
| `obtenerPedidos` | `data`, esperado como `{ data, meta }`. |
| `obtenerPuntosEntrega` | `data.data`. |
| `obtenerConfiguracionEntrega` | `data.data`. |

### Servicios administrativos

| Servicio | Devuelve |
|---|---|
| `getProductosAdmin` | `data`, que contiene `{ data, meta }`. |
| `getProductoAdmin` | `data.data`. |
| `crearProducto`, `actualizarProducto`, `cambiarEstadoProducto` | `data.data`. |
| `getCategoriasAdmin` | `data.data`. |
| `getCategoriaAdmin` | `data.data`. |
| `crearCategoria`, `actualizarCategoria` | `data.data`. |
| `cambiarEstadoCategoria` | `data`, que contiene `{ data, hijosInactivados }`. |
| `getMarcasAdmin` | `data`, que contiene `{ data, meta }`. |
| `getMarcas` (auxiliar) | `data.data`. |
| `getUnidades` | `data`. |
| `getAtributosAdmin` | `data`, que contiene `{ data, meta }`. |
| `getValoresAtributoAdmin` | `data`, que contiene `{ data, meta }`. |
| Mutaciones de atributos | `data.data`. |
| `getAtributosProductoAdmin` y mutaciones | `data.data`. |
| `getVariantesAdmin` y mutaciones | `data.data`. |
| `getPresentacionesAdmin` y mutaciones | `data.data`. |
| `getListasPrecioAdmin` y mutaciones | `data.data`. |
| `getPreciosPresentacionAdmin` y mutaciones | `data.data`. |
| `getInventario`, `getAlertasInventario`, `getHistorialInventario` | `data`. |
| `actualizarStockInventario`, `ajustarStockInventario` | `data`. |
| `getStockVariante` | `data`. |
| `getPedidosAdmin` | `data`, que contiene `{ data, meta }`. |
| `getPedidoAdmin` y acciones de pedido | `data`. |
| `listarPuntosEntrega` | `data`, que contiene `{ data, meta }`. |
| `crearPuntoEntrega`, `actualizarPuntoEntrega`, `cambiarEstadoPuntoEntrega` | `data.data`. |
| `obtenerConfiguracionEntrega`, `actualizarConfiguracionEntrega` | `data.data`. |
| Imágenes | `data` sin normalizar. |

Al agregar o modificar un servicio, revisa la forma real de la respuesta antes de asumir `data.data`.

## Catálogo público

| Método | Ruta | Parámetros | Respuesta esperada |
|---|---|---|---|
| `GET` | `/categorias` | — | `{ data: Categoria[] }` con árbol de subcategorías. |
| `GET` | `/productos` | `categoria`, `busqueda`, `page`, `limit` | `{ data: ProductoPublicoListado[], meta: { page, limit, total } }`. |
| `GET` | `/productos/:slug` | — | `{ data: ProductoPublicoDetalle }` o el objeto sin envoltura. |

### Filtros del listado

- `categoria`: slug de categoría.
- `busqueda`: texto; la UI no busca con menos de 2 caracteres.
- `page`: página solicitada.
- `limit`: tamaño de página. La Home pide `limit=50`.

### Producto público

`ProductoPublicoDetalle` extiende el listado con:

- `descripcion`;
- `variantes`;
- `listasPrecio`.

Cada variante incluye `idVariante`, `sku`, `idListaPrecio`, `valor`, `stockActual` e `imagenes`.

Cada lista incluye `precios` por presentación con `precioUnitario`, `precioReferencia` y `disponible`.

## Carrito

| Método | Ruta | Cuerpo / parámetros | Uso |
|---|---|---|---|
| `GET` | `/carrito` | — | Carrito completo con líneas, total, `lineas` y `unidades`. |
| `GET` | `/carrito/count` | — | Contador liviano `{ count, unidades }`. |
| `POST` | `/carrito/items` | `{ idVariante, idPresentacion, cantidad }` | Agregar una presentación. |
| `PATCH` | `/carrito/items/:idDetalle` | `{ cantidad }` | Fijar la cantidad absoluta de una línea. |
| `DELETE` | `/carrito/items/:idDetalle` | — | Eliminar una línea. |
| `DELETE` | `/carrito` | — | Vaciar el carrito. |

`POST`, `PATCH` y `DELETE` responden con el carrito completo. El frontend guarda esa respuesta y reconcilia las queries del carrito y del contador. `POST` adelanta el contador de forma optimista (el `idDetalle` solo existe tras la respuesta); `PATCH` y `DELETE` actualizan la caché local y revierten si la petición falla.

Cada línea incluye `precioUnitario`, `totalLinea`, `stockActual`, `disponible`, `stockSuficiente`, `motivo`, `producto`, `variante` y `presentacion`. La UI muestra esos importes tal cual y no los recalcula. `total` suma solo las líneas disponibles.

La cantidad se mueve por `salto`, nunca por debajo de `minimo` y como máximo `floor(stockActual / salto) * salto`. Un `404` al editar o eliminar resincroniza carrito y contador.

## Pedidos del cliente

| Método | Ruta | Cuerpo / parámetros | Uso |
|---|---|---|---|
| `POST` | `/pedidos` | Ver variantes abajo | Crear un pedido desde el checkout. |
| `GET` | `/pedidos/mios` | `page`, `limit` | Historial paginado del usuario. |
| `GET` | `/pedidos/:idPedido` | — | Detalle del pedido propio para la confirmación. |

### Cuerpo de creación de pedido

El tipo `CrearPedidoInput` es una unión discriminada por `metodoEntrega`:

```ts
type CrearPedidoInput =
  | {
      nombreContacto: string;
      telefonoContacto: string;
      notas?: string | null;
      metodoEntrega: 'PUNTO_ENTREGA' | 'RECOJO_TIENDA';
      idPuntoEntrega: number;
    }
  | {
      nombreContacto: string;
      telefonoContacto: string;
      notas?: string | null;
      metodoEntrega: 'DELIVERY';
      deliveryZona: string;
      deliveryDireccion: string;
      deliveryReferencia?: string | null;
    };
```

El backend toma las líneas del carrito del usuario y lo vacía al crear el pedido. El frontend invalida carrito y contador después de la creación.

`POST /pedidos` está limitado a 20 pedidos por hora y por usuario; un exceso responde `429`. Si una línea del carrito dejó de ser válida, responde `409` y el checkout muestra el motivo del backend.

La confirmación vive en `/checkout/confirmacion/:idPedido` y carga con `GET /pedidos/:idPedido`, por lo que sobrevive a una recarga. Renderiza `nombreProductoSnapshot`, `presentacionNombre`, `valorAtributoPrincipalSnapshot`, `cantidad`, `totalLinea`, `total` y `estado` sin recalcular importes. Un `404` o `403` muestra un estado controlado con enlace a `/perfil`.

## Entregas públicas

| Método | Ruta | Parámetros | Uso |
|---|---|---|---|
| `GET` | `/entrega/puntos` | Siempre `limit=50` | Puntos de entrega y recojo activos. |
| `GET` | `/entrega/configuracion` | — | Configuración pública de delivery. |

`PuntoEntregaPublico` incluye `idPuntoEntrega`, `nombre`, `descripcion`, `referencia`, `tipo` y `orden`.

`ConfiguracionEntregaPublica` incluye `deliveryHabilitado`, `montoMinimoDelivery` y `mensajeDelivery`.

El checkout filtra los puntos por `tipo`:

- `PUNTO_ENTREGA`;
- `RECOJO_TIENDA`.

Delivery solo se ofrece si `deliveryHabilitado` es verdadero y el total del carrito alcanza `montoMinimoDelivery`.

## Administración de productos

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/productos` | Listado paginado. |
| `GET` | `/admin/productos/:id` | Detalle. |
| `POST` | `/admin/productos` | Crear. |
| `PATCH` | `/admin/productos/:id` | Actualizar. |
| `PATCH` | `/admin/productos/:id/estado` | Cambiar estado con motivo opcional. |

Parámetros del listado:

- `page`;
- `limit`;
- `idCategoria`;
- `estado`: `Borrador`, `Activo`, `Inactivo` o `Descontinuado`;
- `busqueda`.

Cuerpo base de creación/edición:

```ts
{
  idCategoria: number;
  idAtributoPrincipal?: number | null;
  nombre: string;
  descripcionCorta?: string | null;
  descripcion?: string | null;
  destacado?: boolean;
  metaTitulo?: string | null;
  metaDescripcion?: string | null;
}
```

El cambio de estado recibe:

```ts
{
  estado: 'Borrador' | 'Activo' | 'Inactivo' | 'Descontinuado';
  motivo?: string | null;
}
```

## Administración de categorías

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/categorias` | Árbol completo. |
| `GET` | `/admin/categorias/:id` | Categoría individual. |
| `POST` | `/admin/categorias` | Crear. |
| `PATCH` | `/admin/categorias/:id` | Actualizar. |
| `PATCH` | `/admin/categorias/:id/estado` | Cambiar estado. |

Cuerpo de creación/edición:

```ts
{
  nombre: string;
  idCategoriaPadre?: number | null;
  descripcion?: string | null;
  orden?: number;
}
```

El cambio de estado recibe `{ estado: 'Activo' | 'Inactivo' }` y puede devolver `hijosInactivados`.

## Marcas y unidades

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/marcas` | Listado paginado con `page` y `limit`. |
| `POST` | `/admin/marcas` | Crear con `{ nombre }`. |
| `PATCH` | `/admin/marcas/:idMarca` | Renombrar con `{ nombre }`. |
| `PATCH` | `/admin/marcas/:idMarca/estado` | Cambiar estado con `{ estado }`. |
| `GET` | `/admin/unidades` | Unidades de medida. |

El servicio auxiliar de marcas para selects pide `limit=50`. No existe todavía un endpoint de opciones dedicado.

## Atributos

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/atributos` | Listado paginado con `page` y `limit`. |
| `GET` | `/admin/atributos/:idAtributo/valores` | Valores paginados. |
| `POST` | `/admin/atributos` | Crear atributo. |
| `PATCH` | `/admin/atributos/:idAtributo` | Actualizar atributo. |
| `PATCH` | `/admin/atributos/:idAtributo/estado` | Cambiar estado. |
| `POST` | `/admin/atributos/:idAtributo/valores` | Crear valor. |
| `PATCH` | `/admin/atributos/:idAtributo/valores/:idValor` | Actualizar valor. |
| `PATCH` | `/admin/atributos/:idAtributo/valores/:idValor/estado` | Cambiar estado del valor. |

Tipos de atributo: `TEXTO`, `NUMERO`, `BOOLEANO`.

Tipos de visualización: `text`, `color`, `image`.

## Atributos de un producto

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/productos/:idProducto/atributos` | Atributos asignados. |
| `POST` | `/admin/productos/:idProducto/atributos` | Asignar atributo. |
| `PATCH` | `/admin/productos/:idProducto/atributos/:idAtributo` | Actualizar valor. |
| `PATCH` | `/admin/productos/:idProducto/atributos/:idAtributo/estado` | Cambiar estado. |

## Variantes

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/productos/:idProducto/variantes` | Listar variantes. |
| `POST` | `/admin/productos/:idProducto/variantes` | Crear variante. |
| `PATCH` | `/admin/productos/:idProducto/variantes/:idVariante` | Actualizar variante. |
| `PATCH` | `/admin/productos/:idProducto/variantes/:idVariante/estado` | Cambiar estado. |

Cuerpo de creación:

```ts
{
  idValor: number;
  idListaPrecio?: number;
  idMarca?: number | null;
  codigoBarras?: string | null;
  peso?: string | null;
}
```

## Presentaciones

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/productos/:idProducto/presentaciones` | Listar. |
| `POST` | `/admin/productos/:idProducto/presentaciones` | Crear. |
| `PATCH` | `/admin/productos/:idProducto/presentaciones/:idPresentacion` | Actualizar. |
| `PATCH` | `/admin/productos/:idProducto/presentaciones/:idPresentacion/estado` | Cambiar estado. |

Cuerpo de creación:

```ts
{
  nombre: string;
  unidadesReferencia: number;
  salto: number;
  minimo: number;
  principal?: boolean;
  orden?: number;
  precioPrincipal: string;
}
```

El cambio de estado puede incluir `precioPrincipal`.

## Listas de precios

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/productos/:idProducto/listas-precio` | Listar listas. |
| `POST` | `/admin/productos/:idProducto/listas-precio` | Crear lista. |
| `PATCH` | `/admin/productos/:idProducto/listas-precio/:idListaPrecio` | Actualizar lista. |
| `PATCH` | `/admin/productos/:idProducto/listas-precio/:idListaPrecio/estado` | Cambiar estado. |
| `GET` | `/admin/productos/:idProducto/listas-precio/:idListaPrecio/precios` | Listar precios. |
| `POST` | `/admin/productos/:idProducto/listas-precio/:idListaPrecio/precios` | Crear precio. |
| `PATCH` | `/admin/productos/:idProducto/listas-precio/:idListaPrecio/precios/:idPrecio` | Actualizar precio. |
| `PATCH` | `/admin/productos/:idProducto/listas-precio/:idListaPrecio/precios/:idPrecio/estado` | Cambiar estado del precio. |

Cuerpo de lista:

```ts
{
  nombre: string;
  orden?: number;
}
```

Cuerpo de precio:

```ts
{
  idPresentacion: number;
  precioUnitario: string;
}
```

## Imágenes

Todas las subidas usan `FormData` y `Content-Type: multipart/form-data`.

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/imagenes/galeria` | Galería paginada de productos y variantes con su cobertura de imágenes (solo `ADMIN`). |
| `POST` | `/admin/imagenes/producto/:idProducto` | Subir una imagen de producto. Campo `imagen`; campo `principal`. |
| `POST` | `/admin/imagenes/producto/:idProducto/multiples` | Subir varias imágenes. Campo repetido `imagenes`. |
| `DELETE` | `/admin/imagenes/producto/:idImagen` | Eliminar imagen de producto. |
| `PATCH` | `/admin/imagenes/producto/:idImagen/principal` | Marcar como principal. |
| `POST` | `/admin/imagenes/variante/:idVariante` | Subir una imagen de variante. |
| `POST` | `/admin/imagenes/variante/:idVariante/multiples` | Subir varias imágenes de variante. |
| `DELETE` | `/admin/imagenes/variante/:idImagen` | Eliminar imagen de variante. |
| `PATCH` | `/admin/imagenes/variante/:idImagen/principal` | Marcar como principal. |

La subida múltiple devuelve un resultado con `imagenes`, `fallidas`, `totalExitosas` y `totalFallidas`.

`GET /admin/imagenes/galeria` acepta `page`, `limit`, `busqueda` (nombre, slug o SKU),
`idCategoria`, `estado`, `mostrarDesactivados` y `filtro` (`todos`, `faltantes`,
`producto-sin-imagen`, `variantes-sin-imagen`, `completos`). Devuelve `{ data, meta, resumen }`
con las imágenes de cada producto y variante y los contadores de cobertura del filtro base.

`GET /admin/productos/:id` y `GET /admin/productos/:idProducto/variantes` incluyen `imagenes`
(`idImagen`, `url`, `principal`, `ordenImagen`), ordenadas por principal y luego por orden.
Si se elimina la imagen principal, el backend promueve la siguiente imagen disponible.

## Inventario

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/inventario` | Inventario paginado con `page`. |
| `GET` | `/admin/inventario/alertas` | Variantes en o bajo el mínimo, o sin registro. |
| `GET` | `/admin/inventario/:idVariante/historial` | Movimientos de la variante. |
| `PUT` | `/admin/inventario/:idVariante` | Fijar valores absolutos. |
| `PATCH` | `/admin/inventario/:idVariante/ajustar` | Sumar o restar un delta. |

Lectura: `ADMIN` y `EMPLEADO`. Escritura (`PUT`/`PATCH`): solo `ADMIN`.
La UI oculta las acciones de escritura a `EMPLEADO` y a variantes con
`tieneRegistro: false`, porque el backend no crea la fila de inventario
automáticamente. `POST /inventario/movimientos` conserva el permiso legacy
para `ADMIN`/`EMPLEADO` en movimientos operativos; esa decisión sigue pendiente.

Cuerpo de ajuste absoluto:

```ts
{
  stockActual?: number;
  stockMinimo?: number;
  stockMaximo?: number | null;
  motivo?: string;
}
```

Cuerpo de ajuste por delta:

```ts
{
  cantidad: number;
  motivo?: string;
}
```

### Endpoints legacy de stock

`stockVariante.api.ts` usa rutas sin el prefijo `/admin`:

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/inventario/stock/:idVariante` | Stock de una variante. |
| `POST` | `/inventario/movimientos` | Ingreso inicial de stock. |

El movimiento inicial envía:

```ts
{
  idVariante: number;
  tipo: 'IngresoInicial';
  cantidad: number;
}
```

## Pedidos administrativos

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/pedidos` | Listado paginado con `page`, `limit` y `estado` opcional. |
| `GET` | `/pedidos/:idPedido` | Detalle. |
| `PATCH` | `/pedidos/:idPedido/confirmar` | Confirmar. |
| `PATCH` | `/pedidos/:idPedido/entregar` | Marcar como entregado. |
| `PATCH` | `/pedidos/:idPedido/cancelar` | Cancelar con `{ motivo? }`. |

Estados: `PENDIENTE`, `CONFIRMADO`, `ENTREGADO`, `CANCELADO`.

Métodos de entrega: `PUNTO_ENTREGA`, `RECOJO_TIENDA`, `DELIVERY`.

El detalle administrativo incluye datos de contacto, entrega, fechas, motivo de cancelación e ítems con snapshots de producto y presentación.

## Entregas administrativas

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/admin/puntos-entrega` | Listado con `page`, `limit`, `estado` y `tipo`. |
| `POST` | `/admin/puntos-entrega` | Crear punto. |
| `PATCH` | `/admin/puntos-entrega/:idPuntoEntrega` | Actualizar punto. |
| `PATCH` | `/admin/puntos-entrega/:idPuntoEntrega/estado` | Cambiar estado. |
| `GET` | `/admin/configuracion-entrega` | Obtener configuración. |
| `PATCH` | `/admin/configuracion-entrega` | Actualizar configuración. |

Cuerpo de punto:

```ts
{
  nombre: string;
  descripcion?: string | null;
  referencia?: string | null;
  orden?: number;
  tipo: 'PUNTO_ENTREGA' | 'RECOJO_TIENDA';
}
```

Cuerpo de configuración:

```ts
{
  deliveryHabilitado?: boolean;
  montoMinimoDelivery?: number;
  mensajeDelivery?: string | null;
}
```

## Agente Marketplace

`marketplaceAgent.api.ts` no usa Axios ni el backend NestJS. Usa `fetch` contra `VITE_MARKETPLACE_AGENT_URL`. En desarrollo, si la variable falta, cae a `http://127.0.0.1:3031`; en producción no hay fallback y se muestra un error de configuración.

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/health` | Comprobar disponibilidad. |
| `GET` | `/marketplace/status` | Estado de preparación. |
| `GET` | `/marketplace/categories` | Categorías disponibles. |
| `POST` | `/marketplace/preview` | Generar vista previa de publicación. |
| `POST` | `/marketplace/prepare` | Iniciar preparación. |

### Payload normalizado

La pestaña arma el payload con los endpoints admin existentes (`useMarketplaceProducto`), sin tocar NestJS:

```ts
{
  modo: 'producto' | 'variante';
  idVariante?: number;
  idProducto: number;
  nombre: string;
  descripcionCorta: string | null;
  descripcion: string | null;
  estado: string;
  categoria: { nombre: string };
  atributoPrincipal: { nombre: string } | null;
  imagenes: MarketplaceSourceImage[];
  variantes: Array<{
    idVariante: number;
    sku: string;
    idListaPrecio: number;
    estado: string;
    valor: string | null;
    imagenes: MarketplaceSourceImage[];
  }>;
  presentaciones: Array<{
    idPresentacion: number;
    nombre: string;
    unidadesReferencia: number;
    principal: boolean;
    orden: number;
  }>;
  listasPrecio: Array<{
    idListaPrecio: number;
    esPrincipal: boolean;
    precios: Array<{
      idPresentacion: number;
      precioUnitario: string;
    }>;
  }>;
  atributos: Array<{ nombre: string; valor: string }>;
}
```

El hook usa `useVariantesAdmin`, `useListasPrecioAdmin`, `usePreciosPresentacionAdmin`, `usePresentacionesAdmin` y `useProductoAtributosAdmin`, filtra `estado === 'Activo'` y arma la lista principal y, en modo variante, también la lista de la variante seleccionada.

### Cuerpos

`POST /marketplace/preview` recibe:

```ts
{
  product: MarketplaceProductoPayload;
  marketplaceCategory: string;
}
```

`POST /marketplace/prepare` recibe además la descripción final:

```ts
{
  product: MarketplaceProductoPayload;
  marketplaceCategory: string;
  descripcionFinal: string;
}
```

`descripcionFinal` no puede estar vacía y admite hasta 9.000 caracteres. El agente la usa tal cual, sin regenerarla. Si no se envía en preview, el agente genera la descripción automática.

### Respuesta de vista previa

`MarketplacePreview` incluye el anuncio resuelto y metadatos de la presentación:

```ts
{
  productId: number;
  title: string;
  price: number;
  description: string;
  condition: string;
  category: string;
  images: string[];
  sku: string;
  tags: string[];
  colors: string[];
  sizes: string[];
  materials: string[];
  company: string;
  hashtags: string[];
  presentationName: string;
  unitsPerPresentation: number;
}
```

`price` es el `precioUnitario` de la presentación principal. Si `unitsPerPresentation > 1`, la pestaña muestra una advertencia con el precio por presentación antes de preparar.

### Modos

- `producto`: título `<nombre> para Fiestas`, precio de la lista principal, SKU base común, imágenes del producto primero. Colores/tamaños salen del atributo principal y de los atributos de producto. Si alguna variante activa usa otra lista, la descripción automática agrega “El precio puede variar según color o variante”.
- `variante`: título `<nombre> <valor de la variante>`, precio de la lista de esa variante, SKU de la variante, imágenes de la variante primero, color/tamaño solo de esa variante y sin la nota de precios variables. Si la lista de la variante no tiene precio para la presentación principal, la preparación se bloquea; no se usa la lista principal como respaldo.

### Estado y polling

Estados del agente: `idle`, `preparing`, `ready`, `error`.

El estado incluye `productId`, `productName` y, en modo variante, `idVariante` y `variantName`. La pestaña:

- consulta cada 1 s mientras está `preparing`;
- después de `ready`, sigue consultando cada 2,5 s hasta que el agente vuelve a `idle`, con un tope de 10 minutos;
- solo habilita “Preparar” en `idle` o `error`;
- guarda en `sessionStorage`, por producto, los `idVariante` preparados con marca de tiempo. El aviso dice “ya preparada”, no “ya publicada”, y se desmarca si el estado pasa a `error`.

## Errores

El tipo compartido es:

```ts
export interface ApiErrorBody {
  statusCode?: number;
  message?: string | string[];
  error?: string;
}
```

`mensajeErrorApi` se usa en la mayoría de los flujos:

- `429` → "Demasiados intentos. Espera unos minutos y vuelve a intentarlo."
- `message` string → se muestra tal cual.
- `message` array → se une con `. `.
- `error` string → se usa como respaldo.
- Cualquier otro caso → mensaje fallback del contexto.

En servicios y páginas nuevas, usa `isAxiosError<T>()` antes de acceder a `error.response.data`. No uses `any` ni casts artificiales.

<!-- TODO: confirmar con el backend los esquemas exactos de los endpoints admin cuya respuesta varía entre data y data.data. -->
