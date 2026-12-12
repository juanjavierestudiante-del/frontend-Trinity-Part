# Trinity Party — Frontend

SPA de la tienda pública y del panel administrativo de Trinity Party. Incluye catálogo, detalle de producto, carrito, checkout, historial de pedidos y gestión administrativa de productos, categorías, variantes, precios, inventario, entregas y pedidos.

Revisión de esta documentación: **2026-11-18**, contrastada con el código local.

## Stack

- React 19 con JavaScript/JSX y TypeScript/TSX en migración progresiva.
- Vite 8.
- Tailwind CSS 3.
- TanStack React Query 5 para datos remotos.
- Zustand para la sesión.
- React Router DOM 7 con `BrowserRouter`.
- Axios mediante `publicApi` y `adminApi`.
- Decimal.js para cálculos monetarios.
- Playwright para pruebas end-to-end.

## Requisitos

- Node.js 22 LTS (la imagen Docker usa `node:22-alpine`).
- npm.
- Backend NestJS accesible desde el navegador.
- Navegadores de Playwright instalados solo si se ejecutan las pruebas E2E.

En desarrollo no hay proxy de Vite: el frontend llama directamente a `http://localhost:3000` y el backend debe permitir CORS desde `http://localhost:5173` con credenciales. En producción sobre Render Static Site se usa `VITE_API_URL=/api` y un Rewrite `/api/*` hacia el backend, de modo que las peticiones quedan en el mismo origen.

## Inicio rápido

```bash
cp .env.example .env
npm install
npm run dev
```

Configuración mínima de `.env` para desarrollo:

```dotenv
VITE_API_URL=http://localhost:3000
VITE_FEATURE_CATALOGO=true
VITE_FEATURE_CARRITO=false
VITE_FEATURE_COMPRA_PUBLICA=false
```

En local, `VITE_API_URL` es la base del backend sin el prefijo `/api` (`http://localhost:3000`). En producción con el Rewrite del Static Site, el valor correcto es `/api`; las rutas quedan como `/api/auth/login`, `/api/productos`, etc.

La aplicación queda disponible en `http://localhost:5173`. El puerto es fijo (`--strictPort`).

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Inicia Vite en el puerto 5173 con `--strictPort`. |
| `npm run build` | Ejecuta `tsc --noEmit` y después `vite build`. |
| `npm run type-check` | Verifica tipos con `tsc --noEmit`. |
| `npm run lint` | Ejecuta ESLint sobre el proyecto. |
| `npm run preview` | Sirve localmente el resultado del build. |
| `npm run test:e2e` | Ejecuta Playwright; Vite se levanta en `127.0.0.1:5175`. |

## Funcionalidades

- **Tienda pública:** Home, catálogo paginado con búsqueda desde 2 caracteres, filtro por categoría y detalle de producto por slug.
- **Producto:** selección de color, presentación y cantidad; precio según lista de precios efectiva; stock por variante; total por línea con redondeo hacia arriba a la décima.
- **Cuenta:** registro, login único para todos los roles, recuperación de sesión, perfil editable e historial de pedidos propios.
- **Carrito y checkout:** carrito del servidor con `lineas`/`unidades`, cantidades por salto y stock, checkout con validación de líneas y confirmación por `idPedido`; puntos de entrega, recojo en tienda y delivery según configuración del backend.
- **Administración:** dashboard, productos, categorías, marcas, atributos, variantes, presentaciones, listas de precios, imágenes, inventario, pedidos y entregas.
- **Marketplace:** pestaña de preparación de publicaciones que consume un agente externo configurable mediante `VITE_MARKETPLACE_AGENT_URL`.
- **SEO y accesibilidad:** metadatos base, `robots.txt`, `sitemap.xml`, JSON-LD en catálogo y detalle de producto, enlaces de salto, foco visible y soporte de `prefers-reduced-motion`.

## Estructura

```text
src/
├── components/
│   ├── admin/         # Componentes del panel administrativo
│   ├── catalogo/      # Tarjetas, buscador y menú de categorías
│   ├── home/          # Secciones de la Home
│   ├── layout/        # PublicLayout, Navbar, Footer y Container
│   ├── pedidos/       # Filas de detalle de pedido
│   ├── producto/      # Galería, selectores y bloque de compra
│   ├── seo/           # Componente Seo
│   ├── tienda/        # Componentes del carrito
│   └── ui/            # Componentes reutilizables
├── config/            # Flags de funcionalidad
├── hooks/             # Hooks públicos y hooks admin
├── pages/             # Páginas y rutas
├── services/          # Clientes y servicios de API
├── store/             # Store de autenticación con Zustand
├── types/             # Tipos de dominio y de API
└── utils/             # Dinero, errores, Cloudinary y pedidos
```

## Variables de entorno

| Variable | Obligatoria | Uso |
|---|---|---|
| `VITE_API_URL` | Sí | Local: `http://localhost:3000`. Producción con Rewrite: `/api`. |
| `VITE_FEATURE_CATALOGO` | No | `'true'` habilita catálogo, categorías y destacados de la Home. |
| `VITE_FEATURE_CARRITO` | No | `'true'` habilita `/carrito`, `/checkout` y `/checkout/confirmacion`. |
| `VITE_FEATURE_COMPRA_PUBLICA` | No | `'true'` habilita el CTA de compra del detalle de producto. |
| `VITE_GOOGLE_CLIENT_ID` | No | Referenciada por `GoogleButton`; el botón no está montado actualmente. |
| `VITE_MARKETPLACE_AGENT_URL` | No | URL del agente Marketplace. En desarrollo usa `http://127.0.0.1:3031` si falta; en producción debe configurarse explícitamente. |

Los flags se comparan contra el literal `'true'`. Cualquier otro valor, o la ausencia de la variable, equivale a `false`.

## Documentación

- [Índice de documentación](docs/README.md)
- [Arquitectura](docs/arquitectura.md)
- [Configuración](docs/configuracion.md)
- [API](docs/api.md)
- [Desarrollo](docs/desarrollo.md)
- [Despliegue](docs/despliegue.md)
- [SEO](docs/seo.md)
- [Accesibilidad](docs/accesibilidad.md)
- [Interfaz y diseño](docs/ui.md)
- [Instrucciones para agentes](AGENTS.md)
- [Historial de cambios](CHANGELOG.md)

## Limitaciones conocidas

- No hay SSR ni SSG: el SEO dinámico depende de que el crawler ejecute JavaScript.
- `GoogleButton` existe, pero no está importado en ninguna página; el login con Google no está disponible en la UI actual.
- `VITE_MARKETPLACE_AGENT_URL` no aparece en `.env.example`.
- La imagen Docker solo recibe `VITE_API_URL` como build arg; los flags y las demás variables no se incorporan al build con el Dockerfile actual.
- Hay código mixto JS/TS y algunos servicios admin devuelven la respuesta del backend con envolturas distintas.
- Antes de desplegar se deben retirar credenciales y variables legacy de los archivos `.env` locales.

Este directorio tiene repositorio Git propio y está ignorado por el repositorio padre.
