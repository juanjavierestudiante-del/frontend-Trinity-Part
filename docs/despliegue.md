# Despliegue

El repositorio incluye un `Dockerfile` que compila la SPA como sitio estático y la sirve con Nginx. No hay SSR ni SSG. La plataforma real de producción y su configuración de red no están definidas en el repositorio.

## Build local

```bash
npm ci
npm run build
```

El resultado queda en `dist/`. El comando ejecuta primero `tsc --noEmit`; si hay errores de tipos, no se genera el build.

Para revisar el resultado:

```bash
npm run preview
```

## Build con variables

Las variables `VITE_*` se leen en tiempo de compilación. Deben estar definidas en el entorno antes de ejecutar `npm run build`, por ejemplo en `.env`:

```dotenv
VITE_API_URL=https://api.ejemplo.com
VITE_FEATURE_CATALOGO=true
VITE_FEATURE_CARRITO=true
VITE_FEATURE_COMPRA_PUBLICA=true
```

Después del build, cambiar el archivo `.env` no modifica el bundle. Hay que reconstruir.

## Docker

El `Dockerfile` usa dos etapas:

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Construcción:

```bash
docker build --build-arg VITE_API_URL=https://api.ejemplo.com -t trinity-frontend .
```

Ejecución:

```bash
docker run --rm -p 8080:80 trinity-frontend
```

La aplicación queda disponible en `http://localhost:8080`.

### Limitación importante

El Dockerfile solo declara `VITE_API_URL`. No recibe:

- `VITE_FEATURE_CATALOGO`;
- `VITE_FEATURE_CARRITO`;
- `VITE_FEATURE_COMPRA_PUBLICA`;
- `VITE_GOOGLE_CLIENT_ID`;
- `VITE_MARKETPLACE_AGENT_URL`.

Además, `.dockerignore` excluye `.env` y `.env.*`, por lo que los valores locales no entran en la imagen.

Con el Dockerfile actual, los flags quedan como `undefined` y se evalúan como `false`. Para desplegar con catálogo, carrito o compra pública activos hay que:

1. ampliar el Dockerfile con los `ARG`/`ENV` necesarios, o
2. construir la imagen en un entorno que reciba las variables por otra vía, verificando que el bundle final las contenga.

No se debe asumir que el build Docker reproduce la configuración de `.env`.

## Nginx

`nginx.conf` sirve el contenido estático y aplica fallback de SPA:

```nginx
server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

El fallback es necesario para que rutas como `/catalogo`, `/productos/:slug` o `/admin/dashboard` respondan con `index.html` al recargar.

No hay configuración de compresión, caché, headers de seguridad ni TLS en este archivo. Si el despliegue lo requiere, debe añadirse en la infraestructura o en una configuración Nginx adicional.

## Backend y CORS

El frontend usa `withCredentials: true`. El backend debe:

- permitir el origen público exacto del frontend;
- permitir credenciales;
- aceptar `Authorization`;
- emitir la cookie `refresh_token` con `Secure`, `SameSite` y dominio adecuados para HTTPS.

Si el frontend y la API están en dominios distintos, revisa las reglas de cookies de terceros del navegador y la configuración `SameSite`.

## Checklist previo a producción

- [ ] `npm run lint` sin errores ni warnings.
- [ ] `npm run build` correcto.
- [ ] `VITE_API_URL` apunta al backend de producción.
- [ ] Los flags reflejan el estado real de la tienda.
- [ ] El backend permite el origen de producción con credenciales.
- [ ] La cookie de refresh funciona en HTTPS.
- [ ] `public/robots.txt` y `public/sitemap.xml` usan el dominio correcto.
- [ ] Se revisaron los metadatos de `index.html`.
- [ ] Se eliminaron credenciales, usuarios de prueba y archivos `.env.*.bak`.
- [ ] Se rotaron contraseñas expuestas.
- [ ] Se probaron login, catálogo, producto, carrito, checkout y admin en el entorno desplegado.
- [ ] Se verificó la recarga directa de rutas profundas.
- [ ] Se verificó el comportamiento en móvil y escritorio.

## Humo mínimo después del despliegue

1. Abrir `/` y comprobar que cargan categorías y destacados según los flags.
2. Abrir `/catalogo` y navegar a un producto.
3. Cambiar color, presentación y cantidad; verificar precio y stock.
4. Iniciar sesión y comprobar la redirección por rol.
5. Si el carrito está activo, agregar un producto y abrir `/checkout`.
6. Entrar al panel admin con un usuario autorizado.
7. Recargar una ruta profunda como `/admin/pedidos`.
8. Comprobar que un usuario `EMPLEADO` no accede a rutas solo de `ADMIN`.

## Rollback

No hay un mecanismo de rollback definido en el repositorio. Si la plataforma lo permite, conserva la imagen o el directorio `dist` anterior y vuelve a desplegarlo. Documenta el procedimiento real de la plataforma utilizada.

<!-- TODO: documentar la plataforma real de despliegue y el procedimiento de rollback. -->
