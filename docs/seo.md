# SEO

La aplicación es una SPA sin SSR ni prerenderizado. El SEO técnico está implementado parcialmente en el HTML base y en un componente que actualiza el `head` en el navegador.

## Metadatos base

`index.html` incluye:

- `lang="es"`;
- `title`;
- `meta description`;
- `meta robots` con `index, follow`;
- `meta author`;
- `meta theme-color`;
- canonical estático;
- Open Graph (`og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image`, `og:locale`);
- Twitter Card (`summary_large_image`, título, descripción e imagen);
- `preconnect` y carga de Google Fonts.

El canonical y las URLs de Open Graph apuntan a:

```text
https://www.trinitypartyevent.com/
```

Si el dominio de producción cambia, hay que actualizar `index.html`, `public/robots.txt`, `public/sitemap.xml` y la URL base hardcodeada en el JSON-LD `ItemList` de `src/pages/Catalogo/PaginaCatalogo.tsx`.

## Archivos públicos

### `public/robots.txt`

```text
User-agent: *
Allow: /

Disallow: /admin/
Disallow: /api/

Sitemap: https://www.trinitypartyevent.com/sitemap.xml
```

Bloquea el panel administrativo y la ruta `/api/`.

### `public/sitemap.xml`

Incluye las rutas estáticas:

- `/`
- `/catalogo`
- `/nosotros`
- `/contactos`
- `/login`
- `/registro`

No incluye productos ni categorías dinámicas. Para incorporarlos haría falta generarlos en build o servirlos desde el backend.

## Componente `Seo`

`src/components/seo/Seo.tsx` recibe:

```ts
interface SeoProps {
  title: string;
  description?: string;
  jsonLd?: object | object[];
}
```

Comportamiento:

- Actualiza `document.title`.
- Crea o actualiza `meta[name="description"]`.
- Crea o actualiza `meta[property="og:description"]`.
- Inserta un `<script type="application/ld+json">` cuando recibe `jsonLd`.
- Elimina el JSON-LD al desmontar o cambiar.

No actualiza `og:title`, canonical, `og:url` ni Twitter por ruta.

### Páginas que lo usan

| Página | Título | Datos estructurados |
|---|---|---|
| `Home` | "Trinity Party & Events \| Artículos para Fiestas" | No. |
| `PaginaCatalogo` | "Catálogo \| Trinity Party & Events" | `ItemList` si hay productos. |
| `PaginaProducto` | "<nombre> \| Trinity Party & Events" | `Product`. |
| `Contacto` | "Contacto \| Trinity Party & Events" | No. |
| `Nosotros` | "Nosotros \| Trinity Party & Events" | No. |

El resto de páginas (carrito, checkout, login, registro, perfil, admin y 404) no monta `Seo` y conserva el título base del documento.

## JSON-LD

### Producto

`PaginaProducto` genera un objeto `Product` con:

- `name`;
- `description`;
- `image` de la imagen principal;
- `sku` de la variante seleccionada;
- `offers` con `price`, `priceCurrency: "BOB"` y disponibilidad `InStock` u `OutOfStock` cuando hay precio disponible.

El JSON-LD se recalcula con la variante y presentación seleccionadas.

### Catálogo

`PaginaCatalogo` genera un `ItemList` con los productos de la página actual. El listado público usa 20 elementos por defecto y el componente limita el JSON-LD a 50:

```json
{
  "@context": "https://schema.org",
  "@type": "ItemList",
  "name": "Catálogo de productos Trinity Party",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "url": "https://www.trinitypartyevent.com/productos/slug",
      "name": "Nombre del producto"
    }
  ]
}
```

Solo se genera si hay productos cargados.

## Limitaciones

- **Sin SSR/SSG:** los crawlers que no ejecutan JavaScript pueden no ver títulos, descripciones, JSON-LD ni contenido dinámico.
- **Canonical estático:** todas las rutas comparten el canonical de la portada en el HTML inicial.
- **Open Graph parcial:** `og:title` y `og:url` no cambian por ruta.
- **Sitemap estático:** no incluye productos ni categorías.
- **Datos estructurados del cliente:** Google puede tardar en procesarlos o ignorarlos si no renderiza la página.
- **Catálogo paginado:** el `ItemList` solo representa la página visible, no el catálogo completo.

## Recomendaciones

1. Si el SEO orgánico es prioritario, evaluar SSR, SSG o prerenderizado de las rutas públicas.
2. Generar un sitemap dinámico con productos y categorías activas.
3. Añadir canonical por ruta desde el componente `Seo`.
4. Actualizar también `og:title`, `og:url` y Twitter por ruta.
5. Verificar metadatos con las herramientas de Google, Facebook y Twitter/X.
6. Confirmar que las URLs absolutas usan el dominio definitivo.
7. Revisar que las páginas privadas (`/perfil`, `/admin/*`) no se indexen.

<!-- TODO: definir si se implementará SSR/prerender y un sitemap dinámico de productos y categorías. -->
