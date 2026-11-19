# Changelog

El proyecto no tiene releases, tags ni versiones publicadas. `package.json` mantiene la versión `0.0.0`. Este archivo resume los cambios registrados en el historial Git local.

## Unreleased

### Administración

- Detalle de pedidos con el color de la variante desde el snapshot (`e3676e9`, 2026-11-18).
- Ciclo de vida del producto con checklist y cascada (`6301ee8`, 2026-11-12).
- Atributos secundarios del producto (`ed00fed`, 2026-11-11).
- Gestión de variantes con stock inicial (`73c610b`, 2026-11-11).
- Listas de precios y precios por presentación (`7eead27`, 2026-11-11).
- Presentaciones con precio principal obligatorio y principal única (`5a25add`, 2026-11-05).
- Alta y edición de productos con categoría hoja y atributo principal inmutable (`adeeb48`, 2026-11-05).
- Listado de productos con filtros y acciones de estado (`37f3e05`, 2026-11-05).
- Atributos y valores admin con paginación y estados (`1e0fd06`, 2026-10-23).
- Marcas admin con listado paginado y CRUD (`6dddf7a`, 2026-10-23).
- Categorías admin adaptadas al árbol Nest (`d27e406`, 2026-10-23).
- Puntos y configuración de entrega en admin (`9db25e5`, 2026-10-23).
- Acciones de pedido: confirmar, entregar y cancelar con motivo (`315acbd`, 2026-10-20).
- Listado admin de pedidos con paginación, filtro y detalle (`489133c`, 2026-10-20).

### Autenticación

- Login único para tienda y panel (`22e0e8e`, 2026-11-11).
- Sesión con access token en memoria, Bearer y refresh único en 401 (`82b4572`, 2026-10-19).
- Login unificado en `/auth/login`, registro con `+591` y manejo de errores Nest/429 (`c25e9bf`, 2026-10-19).
- `ProtectedRoute` con roles ADMIN, EMPLEADO y CLIENTE (`bcf3b0c`, 2026-10-20).

### Catálogo y producto

- Catálogo habilitado con destacados (`38a81d4`, 2026-10-30).
- Listado paginado y tarjeta con `precioUnitarioDesde` (`f4143ef`, 2026-10-30).
- Detalle con precio por lista, stock y compra deshabilitada (`fceab4d`, 2026-10-31).
- Selector de color, presentación y cantidad (`7bd9b9e`, 2026-10-31).
- Utilidades de dinero y selección de presentación (`878d41d`, 2026-10-31).
- Categorías públicas leyendo el sobre `{ data }` (`6efde34`, 2026-10-24).

### Carrito y checkout

- Flag de carrito apaga su API y `/carrito` con empty state (`3c48405`, 2026-10-20).
- Checkout sin carrito muestra empty state (`305a7a7`, 2026-10-20).
- Perfil tolerante a usuarios sin pedidos (`2afbead`, 2026-10-20).

### Pruebas y documentación

- Actualización de Home y cobertura del catálogo público (`2d9bb77`, 2026-10-31).
- Contrato público y flags actualizados (`2a9d0f6`, 2026-10-31).
- Pendientes de cierre antes del deploy (`b151b9f`, 2026-11-11).

## Notas

- No hay fechas de release ni artefactos publicados.
- Las fechas corresponden a los commits del repositorio local.
- Para el detalle completo, consulta `git log`.
