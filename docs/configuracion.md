# Configuración

Este documento describe las variables, herramientas y decisiones de configuración que afectan al build y al comportamiento de la SPA.

## Variables de entorno

Vite expone al cliente solo las variables que empiezan por `VITE_`. Su valor se incorpora en tiempo de compilación, no se lee en tiempo de ejecución. Cambiar una variable requiere reiniciar el servidor de desarrollo o reconstruir la aplicación.

| Variable | Obligatoria | Valor esperado | Uso |
|---|---|---|---|
| `VITE_API_URL` | Sí | Local: `http://localhost:3000`. Producción con Rewrite: `/api`. | `baseURL` de `publicApi` y `adminApi`. |
| `VITE_FEATURE_CATALOGO` | No | `'true'` o cualquier otro valor | Catálogo, categorías y destacados de la Home. |
| `VITE_FEATURE_CARRITO` | No | `'true'` o cualquier otro valor | Carrito, checkout y confirmación. |
| `VITE_FEATURE_COMPRA_PUBLICA` | No | `'true'` o cualquier otro valor | CTA de compra del detalle de producto. |
| `VITE_GOOGLE_CLIENT_ID` | No | Client ID de Google | Leída por `GoogleButton` en `/login` y `/registro`; si falta, el botón no se renderiza. |
| `VITE_MARKETPLACE_AGENT_URL` | No | URL HTTP del agente | Pestaña Marketplace del detalle de producto. En desarrollo, si falta, usa `http://127.0.0.1:3031`; en producción no hay fallback. |

### `VITE_API_URL`

Tiene dos modos:

**Desarrollo local, llamada directa al backend:**

```dotenv
VITE_API_URL=http://localhost:3000
```

No hay proxy de Vite. En local el navegador llama directamente al backend, que
debe permitir el origen `http://localhost:5173` con credenciales.

**Producción en Render Static Site con Rewrite `/api/*`:**

```dotenv
VITE_API_URL=/api
```

La regla `/api/*` del Static Site debe apuntar al backend y ejecutarse antes del
fallback `/*` → `/index.html`. En este modo la API es same-origin y la cookie de
refresh se configura con `COOKIE_PATH=/api/auth`.

Si la API se llama directamente sin Rewrite, `VITE_API_URL` debe ser el origen
completo del backend, por ejemplo `https://api.ejemplo.com`.

### Flags de funcionalidad

`src/config/features.ts` contiene:

```ts
export const featureCarrito = import.meta.env.VITE_FEATURE_CARRITO === 'true';
export const featureCatalogo = import.meta.env.VITE_FEATURE_CATALOGO === 'true';
export const featureCompraPublica = import.meta.env.VITE_FEATURE_COMPRA_PUBLICA === 'true';
```

La comparación es estricta contra el literal `'true'`. Valores como `TRUE`, `1`, `yes` o una variable ausente equivalen a `false`.

Efectos:

- `featureCatalogo`: `PaginaCatalogo` muestra `EmptyFeature` si está desactivado; la Home no renderiza `FeaturedProducts`.
- `featureCarrito`: `/carrito`, `/checkout` y `/checkout/confirmacion` muestran `EmptyFeature` si está desactivado. Las queries del carrito tampoco se habilitan.
- `featureCompraPublica`: el CTA del producto muestra "Compra disponible próximamente" y queda deshabilitado si está desactivado. Los selectores y el precio siguen visibles.

### `VITE_GOOGLE_CLIENT_ID`

`src/components/ui/GoogleButton/GoogleButton.jsx` lee esta variable y no renderiza nada si falta. El botón está montado en `/login` y `/registro`; al completar el flujo de Google envía el ID token a `POST /auth/google` del backend, que debe tener el mismo valor en `GOOGLE_CLIENT_ID`. El origen `http://localhost:5173` debe estar autorizado en el cliente OAuth Web de Google Cloud Console.

### `VITE_MARKETPLACE_AGENT_URL`

`src/services/admin/marketplaceAgent.api.ts` usa:

```ts
const configuredAgentUrl =
  (import.meta.env.VITE_MARKETPLACE_AGENT_URL ?? '').trim().replace(/\/$/, '');
const agentUrl =
  configuredAgentUrl || (import.meta.env.DEV ? 'http://127.0.0.1:3031' : '');
```

Es una integración independiente del backend NestJS. En desarrollo, si falta la
variable, se usa el agente local. En un build de producción **no hay fallback a
localhost**: si falta, la pestaña Marketplace muestra un error de configuración.
La variable ya está documentada en `.env.example`.

## Archivo `.env` local

`.env.example` contiene:

```dotenv
VITE_API_URL=http://localhost:3000
VITE_GOOGLE_CLIENT_ID=your-google-oauth-web-client-id.apps.googleusercontent.com
VITE_FEATURE_CARRITO=false
VITE_FEATURE_CATALOGO=true
VITE_FEATURE_COMPRA_PUBLICA=false
VITE_MARKETPLACE_AGENT_URL=http://127.0.0.1:3031
```

Para desarrollo, copia el archivo y ajusta los valores:

```bash
cp .env.example .env
```

No publiques el `.env` real. `.gitignore` ignora `node_modules`, `dist` y `.env`. Revisa también cualquier archivo `.env.*` o `.env.*.bak` antes de hacer commit, porque no todos están cubiertos por esa regla.

## Vite

`vite.config.js` es mínimo:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
```

No hay:

- proxy de desarrollo;
- path aliases;
- configuración de `server.port` (el puerto se pasa por script);
- configuración de build personalizada.

`npm run dev` ejecuta `vite --port 5173 --strictPort`. El origen esperado es `http://localhost:5173`.

## TypeScript

`tsconfig.json` usa, entre otras opciones:

- `target: "ESNext"`;
- `module: "ESNext"`;
- `moduleResolution: "bundler"`;
- `jsx: "react-jsx"`;
- `strict: true`;
- `allowJs: true`;
- `checkJs: false`;
- `noEmit: true`;
- `include: ["src"]`.

El proyecto permite archivos `.js` y `.jsx`, pero no verifica tipos dentro de ellos. `npm run build` ejecuta `tsc --noEmit` antes de compilar con Vite.

## ESLint

`eslint.config.js` combina:

- `@eslint/js` recomendado;
- `typescript-eslint` recomendado;
- `eslint-plugin-react-hooks`;
- `eslint-plugin-react-refresh`.

Ignora globalmente `dist`, `.agents`, `.gemini` y `.opencode`. `npm run lint` ejecuta `eslint .`, por lo que también analiza `tests/`.

El baseline esperado es **0 errores y 0 warnings**. No se deben ocultar diagnósticos con `eslint-disable` ni cambiar reglas para obtener un cero artificial.

## Tailwind CSS

`tailwind.config.js` define el tema visual:

```js
colors: {
  primary: {
    DEFAULT: '#863bff',
    dark: '#5b1fb8',
    light: '#ede6ff',
  },
  secondary: '#ff5fa3',
  background: '#faf8ff',
  surface: '#ffffff',
  ink: '#1a0b2e',
  muted: '#6b5fa0',
},
borderRadius: {
  DEFAULT: '0.5rem',
  card: '1rem',
},
boxShadow: {
  brand: '0 4px 24px -4px rgba(134, 59, 255, 0.12)',
  'brand-lg': '0 8px 32px -4px rgba(134, 59, 255, 0.18)',
},
fontFamily: {
  display: ['"Bricolage Grotesque"', 'sans-serif'],
  body: ['"DM Sans"', 'sans-serif'],
},
```

El contenido escaneado es `index.html` y `src/**/*.{js,ts,jsx,tsx}`.

`src/index.css` define estilos base, el fondo global, el anillo de foco visible y la reducción de movimiento para `prefers-reduced-motion`.

## Playwright

`playwright.config.ts`:

- `testDir: './tests/e2e'`;
- `timeout: 30_000`;
- `baseURL: 'http://127.0.0.1:5175'`;
- `headless: true`;
- arranca `npm run dev -- --host 127.0.0.1 --port 5175`;
- reutiliza el servidor existente si no está definida `CI`.

El estado de los mocks E2E no es uniforme. `catalogo-publico.spec.ts` y `home-loading-skeleton.spec.ts` interceptan `http://localhost:3000/**`, el origen real de desarrollo. Los otros diez specs siguen usando `**/api/**`, que no coincide con el `VITE_API_URL=http://localhost:3000` del entorno local; hasta que se migren pueden no interceptar las peticiones y depender del backend real o fallar. En producción con Rewrite, las rutas reales sí llevan el prefijo `/api`.

## Docker

El `Dockerfile` tiene dos etapas:

1. `node:22-alpine` instala dependencias con `npm ci` y ejecuta `npm run build`.
2. `nginx:alpine` sirve `dist` en el puerto 80.

El Dockerfile declara los build args que el código consume:

```dockerfile
ARG VITE_API_URL
ARG VITE_FEATURE_CATALOGO
ARG VITE_FEATURE_CARRITO
ARG VITE_FEATURE_COMPRA_PUBLICA
ARG VITE_MARKETPLACE_AGENT_URL
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_FEATURE_CATALOGO=$VITE_FEATURE_CATALOGO
ENV VITE_FEATURE_CARRITO=$VITE_FEATURE_CARRITO
ENV VITE_FEATURE_COMPRA_PUBLICA=$VITE_FEATURE_COMPRA_PUBLICA
ENV VITE_MARKETPLACE_AGENT_URL=$VITE_MARKETPLACE_AGENT_URL
```

`VITE_GOOGLE_CLIENT_ID` todavía no se incluye en el Dockerfile; para habilitar el
login con Google en una imagen de producción deberá añadirse como build arg. Los
flags se comparan contra `'true'`; si faltan en el build, quedan desactivados.
Ver [Despliegue](despliegue.md).

## CORS y cookies

El frontend usa `withCredentials: true` en `publicApi` y `adminApi`. El backend debe:

- permitir el origen exacto del frontend;
- permitir credenciales;
- aceptar el header `Authorization`;
- emitir la cookie `refresh_token` con las propiedades adecuadas para el entorno.

En desarrollo, el origen es `http://localhost:5173`. En producción, el origen real del sitio.

## Guía de Render

Ver [Render](render.md) para la configuración de servicio, variables de build y
comprobaciones de CORS/cookies.

## Seguridad operativa

Antes de un despliegue:

- eliminar credenciales y usuarios de prueba de los `.env` del frontend y del backend;
- borrar archivos `.env.*.bak`;
- rotar cualquier contraseña expuesta;
- confirmar que `VITE_API_URL` es `/api` con el Rewrite de Render o el origen completo del backend si se llama directamente;
- confirmar que los flags públicos reflejan el estado real de la tienda.
