# Desarrollo

Guía para trabajar en el frontend de Trinity Party.

## Requisitos

- Node.js 22 LTS.
- npm.
- Backend disponible en la URL configurada.
- Navegadores de Playwright si se ejecutan pruebas E2E.

Instalación:

```bash
npm install
cp .env.example .env
```

Ajusta `VITE_API_URL` antes de arrancar. En local se usa la URL completa del backend, por ejemplo `http://localhost:3000`, sin `/api` al final. En producción con el Rewrite del Static Site se usa `/api`.

## Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Vite en `http://localhost:5173`, puerto fijo. |
| `npm run build` | `tsc --noEmit` y `vite build`. |
| `npm run type-check` | Solo verificación de TypeScript. |
| `npm run lint` | ESLint sobre todo el proyecto. |
| `npm run preview` | Sirve el build localmente. |
| `npm run test:e2e` | Playwright con Vite en `127.0.0.1:5175`. |

Para instalar navegadores de Playwright (comando externo de Playwright, no un script de `package.json`):

```bash
npx playwright install
```

## Flujo recomendado

1. Actualiza `main` o la rama base.
2. Crea una rama descriptiva.
3. Implementa el cambio con el menor alcance posible.
4. Ejecuta pruebas focales relacionadas.
5. Ejecuta `npm run lint` y `npm run build`.
6. Revisa `git diff --check`.
7. Documenta cambios de rutas, endpoints, variables o comportamiento.

## Quality gate

Antes de cerrar un cambio:

```bash
npm run lint
npm run build
git diff --check
```

Criterios:

- ESLint debe quedar en **0 errores y 0 warnings**.
- El build debe compilar sin errores de TypeScript.
- No se aceptan nuevos diagnósticos como deuda técnica.
- No se deben ocultar diagnósticos con `eslint-disable` ni cambiar reglas para obtener un cero artificial.
- Ejecuta pruebas E2E focales cuando existan y aporten señal.
- Distingue validación estática, automatizada y manual. Compilar no valida comportamiento.

## Pruebas E2E

Las pruebas viven en `tests/e2e/` y usan Playwright. La configuración levanta Vite en `http://127.0.0.1:5175` y define `baseURL`.

| Spec | Cobertura principal |
|---|---|
| `admin-entregas.spec.ts` | Gestión de puntos y configuración de delivery; sin overflow en tamaños objetivo. |
| `admin-inventario-base.spec.ts` | Inventario físico, presentaciones, límites, historial, paginación y errores de API. |
| `admin-pedidos-logistica.spec.ts` | Snapshots de punto, recojo y delivery; detalle logístico usable. |
| `admin-responsive.spec.ts` | Viewports admin y comportamiento del menú, incluido cierre con Escape. |
| `carrito.optimizations.spec.ts` | Contrato del carrito del servidor: `PATCH` absoluto, salto/mínimo/máximo, errores, 404 con resync y vaciado. |
| `catalogo-publico.spec.ts` | Contrato `{data, meta}`, paginación, color neutro, listas de precios y cantidad. |
| `checkout-logistica.spec.ts` | Cuerpos limpios por método de entrega, delivery deshabilitado o bajo mínimo, 409 y navegación a la confirmación por id. |
| `confirmacion-pedido.spec.ts` | Carga y recarga por `idPedido`, snapshots, 404/403 y mensaje de WhatsApp. |
| `home-loading-skeleton.spec.ts` | Skeletons y resolución independiente de categorías y destacados. |
| `navbar-auto-hide.spec.ts` | Auto-ocultado del Navbar solo en móvil y reaparición al subir o navegar. |
| `perfil-profesional.spec.ts` | Datos reales, avatar, fallback de iniciales, edición y conflicto de teléfono. |
| `pricing-public.spec.ts` | `precioComercialDesde` en tarjetas, precios y totales por línea del backend, y snapshots en la confirmación. |

El estado de los mocks no es uniforme. `catalogo-publico`, `home-loading-skeleton`, `carrito.optimizations`, `checkout-logistica`, `pricing-public` y `confirmacion-pedido` interceptan el origen real de desarrollo:

```ts
await page.route('http://localhost:3000/**', async (route) => {
  // respuesta simulada
});
```

Los specs restantes de admin, navbar y perfil usan el patrón legacy `**/api/**`, que no coincide con `VITE_API_URL=http://localhost:3000` (sin prefijo `/api`). Mientras no se migren, pueden no interceptar las peticiones y depender de un backend real o fallar. Revisa el spec y el origen que mockea antes de asumir que una prueba cubre un flujo completo.

## Convenciones de código

### Componentes

- Un componente por archivo.
- Admin en `.tsx`; los componentes públicos pueden seguir en `.jsx`.
- No exportar helpers de lógica pura desde archivos de componentes si incumple `react-refresh/only-export-components`. Ubícalos en un archivo `.utils.ts` separado.

### Servicios

- Una instancia por contexto: `publicApi` o `adminApi`.
- No importar `axios` directamente.
- Mantén los tipos de dominio en `src/types/` o junto al servicio si son específicos.
- Propaga los tipos desde el servicio hasta el hook y el componente.

### Hooks

- Un hook por dominio.
- Prefijo `['admin', ...]` para consultas administrativas.
- Sin prefijo para consultas públicas.
- Invalida las queries relacionadas en `onSuccess`.
- Para el carrito, invalida tanto `['carrito', idUsuario]` como `['carrito', 'count', idUsuario]` cuando corresponda.

### Estado React

Antes de usar `useEffect` + `setState` para copiar props o resultados de queries, identifica el caso:

- estado derivado que puede calcularse durante el render;
- formulario editable con borrador propio;
- reset por cambio de entidad;
- efecto externo real.

No reinicies formularios por un simple refetch. Reinicia solo por identidad de entidad, configuración persistida relevante o evento explícito de edición, cancelación o guardado.

Las dependencias de `useMemo` y `useEffect` deben reflejar los datos que realmente se usan. No agregues dependencias mecánicamente para silenciar `exhaustive-deps`.

### TypeScript y errores

- Evita `any`. Para datos desconocidos, empieza con `unknown` y estrecha el tipo.
- En errores HTTP, usa `isAxiosError<T>()`.
- Reutiliza `ApiErrorBody` cuando el contrato coincida.
- Para estructuras específicas, define un tipo pequeño con los campos usados.

### Estilos

- Usa las clases del tema de Tailwind: `primary`, `secondary`, `background`, `surface`, `ink`, `muted`.
- No introduzcas una paleta paralela sin justificarlo.
- Mantén los patrones de `Button`, `Card`, `Alert`, `Input` y `Table`.
- Revisa [Interfaz y diseño](ui.md) antes de crear componentes visuales nuevos.

## Cómo agregar un endpoint

1. Añade o actualiza el servicio en `src/services/public/` o `src/services/admin/`.
2. Define los tipos de entrada y salida.
3. Normaliza la respuesta solo si el contrato lo requiere; documenta la forma real.
4. Crea o actualiza el hook de React Query.
5. Agrega la clave de caché correspondiente.
6. Invalida las queries afectadas en las mutaciones.
7. Consume el hook desde la página o componente.
8. Actualiza [API](api.md) y, si cambia comportamiento visible, [Arquitectura](arquitectura.md).

## Cómo agregar una ruta

1. Crea la página en `src/pages/`.
2. Añádela con `lazy()` en `src/App.tsx`.
3. Decide si va dentro de `PublicLayout` o de `AdminLayout`.
4. Si es administrativa, define los roles con `ProtectedRoute`.
5. Añade la navegación en `Navbar` o `AdminLayout` si corresponde.
6. Actualiza la tabla de rutas en [Arquitectura](arquitectura.md).
7. Agrega o ajusta una prueba E2E si el flujo lo justifica.

## Variables y build

Las variables `VITE_*` se incorporan en build. Cambiarlas no afecta a un servidor ya compilado. Reinicia `npm run dev` o vuelve a ejecutar `npm run build`.

El Dockerfile recibe `VITE_API_URL`, los flags públicos (`VITE_FEATURE_CATALOGO`, `VITE_FEATURE_CARRITO`, `VITE_FEATURE_COMPRA_PUBLICA`) y `VITE_MARKETPLACE_AGENT_URL` como build args. Revisa [Despliegue](despliegue.md) para el detalle.

## Limitaciones conocidas

- Migración JS/TS incompleta.
- Sin SSR/SSG.
- El login con Google requiere configurar `VITE_GOOGLE_CLIENT_ID` (frontend) y `GOOGLE_CLIENT_ID` (backend) con el mismo client ID.
- Respuestas admin con envolturas inconsistentes.
- Especificaciones E2E antiguas aún pueden apuntar a contratos o rutas previas; revisa el estado de cada spec antes de confiar en ella.
- `getMarcas` limita a 50 marcas hasta que exista un endpoint de opciones.
