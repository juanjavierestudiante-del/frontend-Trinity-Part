# Interfaz y diseño

La tienda usa una estética "glass lilac": superficies translúcidas, degradados lilas y rosas, bordes claros y sombras suaves. El panel administrativo usa una variante oscura sobre gris.

## Tokens de Tailwind

`tailwind.config.js` define:

| Token | Valor | Uso |
|---|---|---|
| `primary` | `#863bff` | Acciones principales, enlaces y acentos. |
| `primary-dark` | `#5b1fb8` | Hover y texto de acento. |
| `primary-light` | `#ede6ff` | Fondos y superficies lilas. |
| `secondary` | `#ff5fa3` | Degradados y acentos rosas. |
| `background` | `#faf8ff` | Fondo general. |
| `surface` | `#ffffff` | Superficies sólidas. |
| `ink` | `#1a0b2e` | Texto principal. |
| `muted` | `#6b5fa0` | Texto secundario. |

También define:

- `borderRadius.card: 1rem`;
- `boxShadow.brand` y `boxShadow.brand-lg`;
- `fontFamily.display: Bricolage Grotesque`;
- `fontFamily.body: DM Sans`.

Las fuentes se cargan desde Google Fonts en `index.html`.

## Fondo global

`src/index.css` aplica a `#root`:

- fondo `#faf8ff`;
- dos degradados radiales, rosa arriba a la derecha y lila abajo a la izquierda;
- una imagen de fondo de Cloudinary;
- `isolation: isolate` para mantener el fondo detrás del contenido.

El resultado es el fondo lilas con textura que se ve en la tienda pública.

## Tipografía

- Títulos `h1`, `h2`, `h3`: Bricolage Grotesque (`font-display`).
- Cuerpo: DM Sans (`font-body`).
- Se usan pesos altos (`font-black`, `font-bold`) y mayúsculas con tracking amplio para etiquetas pequeñas.

## Componentes base

### Button

Variantes disponibles en `src/components/ui/Button/Button.jsx`:

- `primary`;
- `secondary`;
- `success`;
- `danger`;
- `outline`;
- `ghost`;
- `glass`;
- `light`;
- `gray`.

Tamaños:

- `xs`, `sm`, `md`, `lg`;
- `icon-sm`, `icon`, `icon-lg`.

Soporta `as` para renderizar como enlace, `loading`, `disabled`, `pill` e icono opcional. Aplica foco visible, `aria-busy`, `aria-disabled` y bloqueo de navegación cuando está deshabilitado y no es un `<button>` nativo.

### Card

Variantes:

- `default`;
- `glass`;
- `solid`;
- `elevated`;
- `interactive`;
- `highlight`;
- `subtle`;
- `admin`;
- `metric`;
- `danger`;
- `warning`.

Acepta `accent` (`brand`, `success`, `warning`, `danger`), `padding` (`none`, `sm`, `md`, `lg`) y `interactive` para elevación al hover.

### Alert

Tipos:

- `success`;
- `danger`;
- `warning`;
- `info`;
- `loading`;
- `empty`.

Los tipos `danger` y `warning` usan `role="alert"`; el resto usa `role="status"`. Permite cierre opcional.

### Toast

Aviso fijo construido sobre `Alert`, con acción opcional y cierre. Se posiciona por encima de `BarraCompraMovil` en móvil y abajo a la derecha en escritorio. Se usa para confirmar acciones que deben verse aunque el usuario esté scrolleado.

### Badge

Variantes:

- `success`;
- `warning`;
- `danger`;
- `failure`;
- `info`;
- `primary`;
- `gray`;
- `indigo`.

Tamaños `sm`, `md` y `lg`. Se usa para estados de producto, pedido y entrega.

### Otros componentes

- `Input`, `Textarea`, `Select`, `Label`.
- `Modal`, `ConfirmDialog`.
- `Table`, `TableHead`, `TableBody`, `TableRow`, `TableCell`, `TableHeadCell`.
- `Tabs` y `TabItem`.
- `Loader`, `Skeleton`, `StatusMessage`.
- `ToggleSwitch`.
- `Sidebar`, `SidebarItem`, `SidebarItems`, `SidebarItemGroup`, `SidebarLogo`.
- `EmptyFeature` para funcionalidades desactivadas.
- `ErrorBoundary` para errores de renderizado.
- `AuthShell` para login y registro.
- `GoogleButton`, presente pero no montado.

## Patrones de la tienda

### Home

- Hero con imagen y llamado a la acción.
- Categorías.
- Productos destacados, solo si `featureCatalogo` está activo.
- Promociones.

### Catálogo

- Encabezado con buscador.
- Menú de categorías en `aside` para escritorio y `<details>` para móvil.
- Grid de tarjetas con skeleton durante la carga.
- Paginación basada en `meta.total` y `meta.limit`.

### Producto

- Galería a la izquierda y bloque de compra a la derecha en escritorio.
- En móvil, el orden se adapta y el CTA puede mostrarse antes o después de las opciones.
- `BarraCompraMovil` aparece cuando el CTA principal sale del viewport.
- El resumen muestra color, presentación, precio, stock, máximo comprable y lista de precios.
- Tras agregar, el CTA confirma "Agregado al carrito" durante ~2,4 s sin spinner ni bloqueo. Un `Toast` visible muestra el detalle y el enlace "Ver carrito"; si falla, revierte el contador y ofrece "Reintentar".

### Carrito y checkout

- Tarjetas glass para líneas y resumen.
- Controles de cantidad por salto, mínimo y máximo de stock, deshabilitados en los límites.
- La confirmación del pedido se carga por id y muestra los snapshots guardados.
- Checkout con métodos de entrega en tarjetas seleccionables.
- Delivery se deshabilita si no está habilitado o si el total no alcanza el mínimo.

### Perfil

- Tarjeta de identidad con avatar o iniciales.
- Edición inline de datos.
- Historial de compras expandible.

## Patrones del panel admin

- Fondo `bg-gray-900`.
- Sidebar oscuro con iconos y estado activo.
- Tarjetas `variant="admin"` o `variant="metric"`.
- Tablas con texto claro y bordes `gray-700`.
- Formularios con inputs oscuros (`dark`).
- Modales para confirmaciones y cancelaciones.
- Estados con `Badge`.
- Mensajes de éxito y error con `Alert`.

El detalle de producto usa pestañas para información, imágenes, variantes, listas de precios, presentaciones, atributos, estado y Marketplace.

## Responsive

Los breakpoints son los de Tailwind:

- `sm`: 640 px;
- `md`: 768 px;
- `lg`: 1024 px;
- `xl`: 1280 px.

Puntos importantes:

- El Navbar muestra enlaces de escritorio desde `lg` (1024 px); por debajo usa el menú móvil.
- El auto-ocultado por scroll del Navbar solo se activa por debajo de 768 px.
- El bloque de compra cambia de disposición en `lg`.
- Las tablas admin permiten scroll horizontal controlado.
- Las pruebas E2E cubren anchos de 320 px, 375 px, 768 px y escritorio en varios flujos.
- Se usan `min-w-0`, `break-words` y `overflow-x-hidden` para evitar desbordes.

## Movimiento

- `animate-fade-in-up` para entrada suave.
- `animate-float-soft` para flotación lenta.
- Transiciones de hover en tarjetas y botones.
- `prefers-reduced-motion` reduce animaciones y transiciones.

## Lineamientos

- Usa los tokens del tema; no introduzcas colores sueltos sin necesidad.
- Reutiliza `Button`, `Card`, `Alert`, `Input` y `Table` antes de crear variantes nuevas.
- Mantén el contraste entre texto y fondo.
- Respeta el foco visible.
- Evita duplicar la lógica visual de un componente existente.
- En móvil, prioriza objetivos táctiles grandes y evita el desborde horizontal.
- No reduzcas el logo grande del Navbar: es una decisión de producto.
- No cambies la estética glass por una interfaz plana sin una razón de producto.
