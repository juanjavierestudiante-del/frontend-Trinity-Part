# Despliegue en Render — Frontend React/Vite

Guía de preparación. No crea servicios, no modifica el panel de Render y no
contiene valores de producción.

## Opción A — Static Site

| Campo | Valor |
| --- | --- |
| Tipo | Static Site |
| Repositorio | `frontend` |
| Rama | `main` |
| Región | Oregon |
| Root Directory | `.` |
| Build Command | `npm ci --include=dev && npm run build` |
| Publish Directory | `dist` |
| Rewrite 1 | Source `/api/*` → Destination `https://<backend>.onrender.com/*`, acción `Rewrite` |
| Rewrite 2 | Source `/*` → Destination `/index.html`, acción `Rewrite` |

Las reglas se aplican de arriba hacia abajo. La regla `/api/*` debe ir antes del
fallback de SPA; si se invierte, las llamadas a la API reciben `index.html`.

`npm run build` ejecuta `tsc --noEmit && vite build`, por lo que necesita las
devDependencies (`--include=dev` evita que un `NODE_ENV=production` las omita).
Si se requiere una versión concreta de Node, definir `NODE_VERSION=22`.

Las variables `VITE_*` deben existir **en el build** del Static Site. No se leen
en runtime. Render no aplica el rewrite si existe un recurso en la ruta, así que
`/*` → `/index.html` no rompe `/assets/*`.

## Opción B — Web Service con Docker

| Campo | Valor |
| --- | --- |
| Tipo | Web Service (Docker) |
| Repositorio | `frontend` |
| Rama | `main` |
| Región | Oregon |
| Root Directory | `.` |
| Dockerfile | `./Dockerfile` |
| Health Check Path | `/` (o el path que Render permita para estáticos) |

El `Dockerfile` compila con Node 22, sirve con Nginx y aplica fallback de SPA.
Debe recibir los build args:

- `VITE_API_URL`
- `VITE_FEATURE_CATALOGO`
- `VITE_FEATURE_CARRITO`
- `VITE_FEATURE_COMPRA_PUBLICA`
- `VITE_MARKETPLACE_AGENT_URL` (opcional)

Render traduce las variables de entorno del servicio a build args de Docker
durante el build, así que basta con declararlas como variables del servicio; el
`Dockerfile` ya declara los `ARG` correspondientes. No se deben usar variables
`VITE_*` para secretos, porque quedan en el bundle.

Recomendación: para este SPA Vite conviene la **Opción A (Static Site)**: es más
simple, no requiere mantener Nginx ni una imagen, y Render aplica el rewrite de
SPA desde el panel. La Opción B es válida si se necesita control total del
servidor o ya se usa Docker en el resto del stack.

La Opción B no usa las reglas de Rewrite del Static Site. En ese caso
`VITE_API_URL` debe ser el origen público del backend y el backend debe aceptar
CORS con credenciales desde el origen del frontend.

## Variables de build

| Variable | Obligatoria | Valor |
| --- | --- | --- |
| `VITE_API_URL` | Sí | `/api` con el Rewrite de Render. En local se usa `http://localhost:3000` sin proxy. |
| `VITE_FEATURE_CATALOGO` | No | `true` o `false` |
| `VITE_FEATURE_CARRITO` | No | `true` o `false` |
| `VITE_FEATURE_COMPRA_PUBLICA` | No | `true` o `false` |
| `VITE_MARKETPLACE_AGENT_URL` | No | URL pública del agente; sin fallback a localhost en producción |

### Importador personal

No definir `VITE_IMPORTADOR_ENABLED` en Render. Su valor predeterminado es
`false`. Solo el literal `true` registra las rutas `/admin/importador` y el
enlace “Importador IA”. En local se usa `frontend/.env.local` con
`VITE_IMPORTADOR_ENABLED=true`. El `Dockerfile` no declara esta variable, así que
los builds Docker de producción quedan desactivados. La protección autoritativa
está en el backend (`IMPORTADOR_ENABLED`).

No incluir secretos: todo `VITE_*` termina en el bundle público.

## Nginx y rutas

`nginx.conf` ya incluye:

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

Esto permite recargar `/catalogo`, `/productos/:slug`, `/admin/dashboard` y el
resto de rutas de React Router.

## Comprobaciones previas

1. Construir con las variables de producción, no con el `.env` local.
2. Verificar que el bundle no contiene `localhost` ni `127.0.0.1`:

   ```bash
   grep -RInE 'localhost:(3000|5173|8080)|127\.0\.0\.1:(3031|3000|5173)' dist || true
   ```

   Una cadena `http://localhost` suelta puede aparecer dentro de una librería
   (por ejemplo, react-router la usa como base interna de URL); eso no es
   configuración de la app. Lo que no debe aparecer es una URL local como API o
   como agente Marketplace.

3. Confirmar que `VITE_API_URL=/api` y que existe la regla `/api/*` antes del
   fallback de SPA.
4. Confirmar los flags comerciales antes de publicar.
5. Comprobar que `GET /api/health` devuelve JSON, no `index.html`.
6. Probar login, refresh, perfil, catálogo, carrito, checkout e inventario.

## CORS y cookies

El frontend envía `withCredentials: true` y no lee la cookie de refresh. Con el
Rewrite `/api/*`, las peticiones son same-origin para el navegador y la cookie
de refresh es first-party.

Configuración esperada:

- Frontend: `VITE_API_URL=/api`.
- Backend: `FRONTEND_URL=https://<frontend>.onrender.com`, `COOKIE_SECURE=true`,
  `COOKIE_SAMESITE=lax`, `COOKIE_PATH=/api/auth`.
- La cookie debe quedar bajo el dominio del frontend, con `Path=/api/auth`,
  `HttpOnly`, `Secure` y `SameSite=Lax`.
- No configurar `Domain=.onrender.com`.

`COOKIE_PATH=/auth` es solo para llamadas directas a la API; con el Rewrite no
coincide con `/api/auth/*` y el refresh fallaría.
