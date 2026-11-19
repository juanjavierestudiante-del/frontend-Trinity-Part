# Accesibilidad

El proyecto aplica mejoras orientadas a WCAG 2.2, pero no cuenta con una auditoría formal ni con pruebas automatizadas de accesibilidad. Este documento describe lo implementado y lo que falta verificar.

## Medidas globales

### Enlaces de salto

- `PublicLayout` incluye "Saltar al contenido principal" hacia `#main-content`.
- `AdminLayout` incluye "Saltar al contenido principal" hacia `#admin-main`.
- Ambos enlaces son `sr-only` y se hacen visibles al recibir foco.
- Los `<main>` tienen `tabIndex={-1}` para recibir el foco del enlace.

### Foco visible

`src/index.css` aplica un anillo de foco global:

```css
a:focus-visible,
button:focus-visible,
[tabindex]:focus-visible {
  @apply outline-none ring-2 ring-primary ring-offset-2 ring-offset-background rounded;
}
```

Los componentes también usan `focus-visible` en botones, enlaces y controles personalizados.

### Movimiento reducido

`prefers-reduced-motion: reduce` reduce animaciones, transiciones y `scroll-behavior`. La galería de producto también consulta esa preferencia.

### Contraste y tipografía

- El texto principal usa `ink` sobre fondos claros.
- El panel admin usa texto claro sobre gris oscuro.
- Las fuentes son Bricolage Grotesque para títulos y DM Sans para cuerpo.
- No hay una verificación automática de contraste en el repositorio.

## Componentes

### Navbar

- Botones de búsqueda, carrito, menú y cierre de sesión tienen `aria-label`.
- El botón de menú móvil usa `aria-expanded` y `aria-controls`.
- El Navbar se oculta en móvil al hacer scroll, pero reaparece al subir, al abrir el menú, al navegar o cuando el foco de teclado está dentro.
- El logo grande que sobresale es intencional.

### Catálogo

- `BuscadorProductos` tiene etiqueta accesible y botón para limpiar.
- `ProductoCard` usa `role="img"` y `aria-label` para el fallback de imagen.
- Los skeletons se marcan `aria-hidden`.
- El menú de categorías usa un botón con `aria-label` para expandir subcategorías; no expone `aria-expanded` ni `aria-controls` (mejora pendiente).
- El contador de resultados usa `aria-live="polite"`.

### Detalle de producto

- `SelectorColor` y `SelectorPresentacion` usan `role="radiogroup"`, `role="radio"` y `aria-checked`.
- `SelectorCantidad` tiene etiquetas accesibles para disminuir, aumentar y editar la cantidad, además de `aria-describedby`.
- `PrecioLineaDisplay` usa regiones con `aria-label` y `aria-live`.
- `ProductoGaleria` usa `aria-label` por miniatura, `aria-current` y controles anterior/siguiente.
- `Carousel` usa `role="region"`, `aria-roledescription="carrusel"`, `aria-label`, `aria-live` y botones con etiqueta.
- `BarraCompraMovil` usa `aria-label="Compra rápida"` y `aria-live` para el precio.
- El bloque de opciones móvil usa `<details>`/`<summary>` y mantiene el foco visible.

### Formularios

- `Input`, `Textarea`, `Select` y `Label` se usan con etiquetas asociadas.
- Los mensajes de error de formularios críticos usan `role="alert"`.
- `Alert` usa `role="alert"` y `aria-live="assertive"` para errores y advertencias; `role="status"` y `aria-live="polite"` para el resto.
- Los botones con carga usan `aria-busy` y `disabled`.

### Administración

- `AdminLayout` tiene enlace de salto, sidebar navegable y botón móvil con `aria-expanded` y `aria-controls`.
- El menú se cierra con Escape.
- Las tablas usan componentes `Table` con estructura semántica.
- Los botones de icono incluyen etiquetas o texto visible.
- `CategoriasPage` usa `aria-expanded` en los nodos del árbol.

## Formularios y validación

- El checkout valida nombre, teléfono boliviano y método de entrega.
- El teléfono acepta formatos como `71234567` o `+59171234567`.
- Los errores se muestran junto al campo y en un resumen cuando corresponde.
- El perfil valida nombre, apellido y teléfono.
- No hay una revisión sistemática de todos los formularios admin con lector de pantalla.

## Responsive y objetivos táctiles

Varias pruebas E2E verifican que las vistas admin, checkout, perfil, entregas e inventario no desborden en anchos objetivo. También se usan controles de al menos 44×44 px en acciones móviles críticas, aunque no es una regla aplicada de forma exhaustiva.

## Pruebas manuales recomendadas

1. Navegar toda la tienda solo con teclado.
2. Verificar el orden de tabulación y la visibilidad del foco.
3. Probar los enlaces de salto en tienda y admin.
4. Usar un lector de pantalla en Home, catálogo, producto, carrito y checkout.
5. Verificar los selectores de color y presentación con teclado.
6. Revisar los mensajes de error y éxito con `aria-live`.
7. Probar con `prefers-reduced-motion` activado.
8. Verificar contraste con una herramienta dedicada.
9. Revisar zoom al 200 % y anchos de 320 px.
10. Comprobar que el menú admin se abre, navega y cierra con Escape.

## Limitaciones

- No hay tests automatizados con axe, Pa11y ni Lighthouse CI.
- No hay auditoría WCAG documentada.
- No se ha verificado compatibilidad completa con lectores de pantalla.
- Algunos controles personalizados (radios visuales, selectores de color) dependen de semántica ARIA manual.
- El botón de expansión de subcategorías del catálogo no anuncia su estado con `aria-expanded`/`aria-controls`.
- El contenido dinámico y los mensajes de error no están cubiertos de forma exhaustiva.
- La accesibilidad de las tablas y formularios admin requiere revisión manual.

<!-- TODO: incorporar una auditoría WCAG formal y pruebas automatizadas de accesibilidad. -->
