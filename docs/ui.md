# Guía de colores de la UI

Fuentes de verdad: `src/styles/tokens.css` (variables RGB), `tailwind.config.js` (utilidades), `src/styles/tokens.ts` (`PALETA` del canvas de compartir) y `scripts/check-tokens.mjs` (validación).

## 1. Regla principal

- En componentes: **nunca** `#hex`, `rgb()/rgba()`, `hsl()` ni clases de la paleta por defecto de Tailwind (`gray-*`, `red-*`, `green-*`, `yellow-*`, etc.). Usar siempre tokens semánticos (`bg-primary`, `text-muted-strong`, `border-danger`, etc.).
- Los literales de color viven solo en `tokens.css`, `index.html` (`theme-color`) y `tokens.ts`/`index.css` para el canvas y el fondo.
- Blanco de texto sobre superficies de marca: usar `text-white` / `placeholder-white` (no existe token `--color-white`). Los fondos y bordes translúcidos blancos usan el token `glass` con `/opacidad`.
- Deuda conocida: el tema oscuro del panel admin conserva clases `gray-*` heredadas; no añadir clases de la paleta por defecto en código nuevo.

## 2. Tokens

### Marca

| Token | Valor | Uso | Dónde NO usarlo |
|---|---|---|---|
| `primary` (`--color-primary`) | `134 59 255` · `#863bff` | Acciones principales sólidas, iconos, acentos, enlaces sobre blanco (5.14:1) | Texto sobre `primary-light`/glass (4.25–4.49:1); texto blanco sobre `secondary` |
| `primary-dark` (`--color-primary-dark`) | `91 31 184` · `#5b1fb8` | Hover de `primary`; texto/acento sobre lila/glass; precios y totales | Texto sobre fondos oscuros del admin |
| `primary-light` (`--color-primary-light`) | `237 230 255` · `#ede6ff` | Fondos lilas, superficies seleccionadas, `bg-primary-light/55` (excepción) | Texto; no poner `text-primary` encima |
| `secondary` (`--color-secondary`) | `255 95 163` · `#ff5fa3` | Decoración, canvas y compatibilidad; no usar como texto ni detrás de texto blanco | Texto sobre fondos claros (2.69:1); fondo con texto blanco (2.83:1) |
| `secondary-strong` (`--color-secondary-strong`) | `190 24 93` · `#be185d` | Texto/acento rosa accesible; fondos con texto blanco (Registrarse, Destacado, contador) | Sustituir el rosa decorativo original donde se busque ese tono |
| `secondary-strong-hover` (`--color-secondary-strong-hover`) | `157 23 77` · `#9d174d` | Hover de botones `secondary-strong` | Texto sobre fondos oscuros |
| `brand-surface` (`--color-brand-surface`) | `109 63 209` · `#6d3fd1` | Inicio del degradado de marca: `from-brand-surface via-brand-surface via-[70%] to-gradient-rose` (Navbar, Hero, Footer) | Texto suelto o componentes; no confundir con `primary` |
| `gradient-rose` (`--color-gradient-rose`) | `155 87 192` · `#9b57c0` | Extremo final del degradado de marca y tintes `to-gradient-rose/*` | Texto (para texto rosa usar `secondary-strong`) |

### Texto

| Token | Valor | Uso | Dónde NO usarlo |
|---|---|---|---|
| `ink` (`--color-ink`) | `26 11 46` · `#1a0b2e` | Texto principal, títulos y cuerpo | Fondos oscuros del admin |
| `muted` (`--color-muted`) | `107 95 160` · `#6b5fa0` | Solo ramas oscuras del admin y valores por defecto de componentes compartidos en contexto admin (`Input`/`Select` con `dark`, `ItemPedidoRow` en `PedidosPage`) | Público: usar `muted-strong` |
| `muted-strong` (`--color-muted-strong`) | `92 79 140` · `#5c4f8c` | Texto secundario público, helpers claros/glass, `placeholder-muted-strong`, `ItemPedidoRow` en Perfil | Ramas `dark` del admin (pendiente `--color-muted-on-dark`) |

### Superficie

| Token | Valor | Uso | Dónde NO usarlo |
|---|---|---|---|
| `background` (`--color-background`) | `250 248 255` · `#faf8ff` | Fondo lila base histórico; offset de foco (`ring-offset-background`) | Fondo visible actual (se usa `page-bg` como respaldo) |
| `page-bg` (`--color-page-bg`) | `226 214 248` · `#e2d6f8` | Respaldo lila de `html`, `body` y `#root` detrás de los radiales e imagen de nubes | Texto, bordes o componentes |
| `surface` (`--color-surface`) | `255 255 255` · `#ffffff` | Superficies sólidas (`bg-surface`, inputs claros, `Card` solid) | Sustituir `glass` en overlays translúcidos |
| `glass` (`--color-glass`) | `255 255 255` · `#ffffff` | Overlays y bordes translúcidos con `/opacidad` (`bg-glass/25`, `border-glass/50`, `from-glass/85`, etc.) | Texto; usarlo sólido sin escala |

### Estados

| Familia | Token y valor | Uso | Dónde NO usarlo |
|---|---|---|---|
| **success** | `--color-success` `22 163 74` `#16a34a`; `--color-success-hover` `21 128 61` `#15803d`; `--color-success-surface` `240 253 244` `#f0fdf4`; `--color-success-surface-strong` `220 252 231` `#dcfce7`; `--color-success-border` `187 247 208` `#bbf7d0`; `--color-success-text` `22 101 52` `#166534` | Botón `success`, fondos/bordes/textos de Alert y Badge, accent de Card | Mezclar familias; usar `success` como texto sobre fondos claros (usar `success-text` sobre `success-surface`) |
| **danger** | `--color-danger` `220 38 38` `#dc2626`; `--color-danger-hover` `185 28 28` `#b91c1c`; `--color-danger-strong` `185 28 28` `#b91c1c`; `--color-danger-light` `252 165 165` `#fca5a5`; `--color-danger-surface` `254 242 242` `#fef2f2`; `--color-danger-surface-strong` `254 226 226` `#fee2e2`; `--color-danger-border` `254 202 202` `#fecaca`; `--color-danger-text` `153 27 27` `#991b1b` | Botón `danger`, bordes/iconos/asterisco con `danger`; texto de error claro/glass con `danger-strong`; errores y bordes suaves en `dark` con `danger-light`; superficies/textos de Alert y Badge | Usar `danger` como texto de error (usar `danger-strong` o `danger-text`); usar `danger-light` como texto sobre fondo claro |
| **warning** | `--color-warning` `180 83 9` `#b45309`; `--color-warning-hover` `146 64 14` `#92400e`; `--color-warning-surface` `255 251 235` `#fffbeb`; `--color-warning-surface-strong` `254 243 199` `#fef3c7`; `--color-warning-border` `253 230 138` `#fde68a`; `--color-warning-text` `146 64 14` `#92400e` | Botón `warning`, Alert/Badge/Card warning | Sustituir por `yellow-*`/`amber-*`; usar `warning` como texto sobre `warning-surface` (usar `warning-text`) |
| **info** | `--color-info` `59 130 246` `#3b82f6`; `--color-info-hover` `37 99 235` `#2563eb`; `--color-info-surface` `239 246 255` `#eff6ff`; `--color-info-surface-strong` `219 234 254` `#dbeafe`; `--color-info-border` `191 219 254` `#bfdbfe`; `--color-info-text` `30 64 175` `#1e40af` | Icono/acento info, Alert/Badge info | Usar `info` como texto sobre `info-surface` (usar `info-text`) |

> **Nota:** `--color-danger-hover` y `--color-danger-strong` comparten el valor `#b91c1c` **a propósito**: el primero es el hover del botón `danger` y el segundo el texto de error en ramas clara/glass. Son roles distintos aunque coincidan en hex; no unificarlos por valor.

### Neutral y WhatsApp

| Familia | Token y valor | Uso | Dónde NO usarlo |
|---|---|---|---|
| **neutral** | `--color-neutral-bg` `249 250 251` `#f9fafb`; `--color-neutral-bg-soft` `243 244 246` `#f3f4f6`; `--color-neutral-bg-hover` `229 231 235` `#e5e7eb`; `--color-neutral-line` `229 231 235` `#e5e7eb`; `--color-neutral-border` `209 213 219` `#d1d5db`; `--color-neutral-icon` `156 163 175` `#9ca3af`; `--color-neutral` `107 114 128` `#6b7280`; `--color-neutral-hover` `75 85 99` `#4b5563`; `--color-neutral-text-soft` `55 65 81` `#374151`; `--color-neutral-text` `31 41 55` `#1f2937`; `--color-neutral-text-strong` `17 24 39` `#111827` | Controles neutros, botones `secondary`/`light`/`gray`, bordes, inputs y textos neutros; `placeholder-neutral` (`#6b7280`) | Texto principal (usar `ink`); acentos de marca; como sustituto de `muted-strong` en público |
| **whatsapp** | `--color-whatsapp` `37 211 102` `#25d366`; `--color-whatsapp-hover` `30 190 93` `#1ebe5d`; `--color-whatsapp-text` `5 46 22` `#052e16` | Botón WhatsApp (`bg-whatsapp border-whatsapp text-whatsapp-text hover:bg-whatsapp-hover`) | Texto blanco sobre el verde (1.98:1); mezclarlo con `primary`/`secondary` |

## 3. `muted` vs `muted-strong`

| Ámbito | Token | Ejemplos |
|---|---|---|
| Público (claro/glass) | `muted-strong` `#5c4f8c` | `text-muted-strong`, `placeholder-muted-strong`, helpers de `Input`/`Select` claros o glass, `ItemPedidoRow` en Perfil |
| Admin oscuro | `muted` `#6b5fa0` | `Input`/`Select` con `dark`, `ItemPedidoRow` en `PedidosPage` |

Regla: en público **nunca** `text-muted`; en `dark` del admin **no** usar `muted-strong`. El `muted` actual sobre `#111827` da 3.18:1 (pendiente de token oscuro, ver sección 9).

## 4. Escala glass

| Tipo | Niveles | Uso típico |
|---|---|---|
| Fondos | `/15` `/25` `/35` `/60` `/85` | `/15` superficie suave; `/25` chips/paneles; `/35` opciones; `/60` tarjetas con más cuerpo; `/85` máxima presencia |
| Bordes | `/15` `/25` `/35` `/50` `/70` | `/15` hairline; `/25` controles; `/35` tarjetas; `/50` estándar; `/70` borde fuerte |
| Divisores | `divide-glass/50` | Listas y separadores |

- Clases: `bg-glass/*`, `border-glass/*`, `divide-glass/*`, `from-glass/*`, `via-glass/*`, `to-glass/*` (siempre con `/opacidad`).
- **Regla de estados:** normal, hover y seleccionado deben seguir siendo distintos; si dos estados eran distintos antes, no deben colapsar al normalizar.
- Valores fuera de escala solo valen si están en la lista de excepciones de la sección 5.

## 5. Excepciones documentadas

| Ámbito | Valores actuales | Por qué se conservan |
|---|---|---|
| `Card` · gradientes de las 6 variantes | `default` `from-primary-light/80 via/65 to-gradient-rose/10`; `glass` `60/45/10`; `elevated` `85/70/15`; `interactive` `75/60/10`; `highlight` `80/60/15`; `subtle` `45/30/5` | Los stops distintos mantienen las 6 variantes visualmente diferentes; al normalizarlos `interactive`/`highlight` y `default`/`elevated` colapsaban |
| `Card` · `metric` | `border-primary/15 bg-primary-light/70` | Se usa en `DashboardPage` admin con `bg-gray-800`; cambiar a `/60` alteraba el admin por orden de cascada |
| `CategoriaCard` | `from-primary-light` sólido; `via-primary-light/60 to-gradient-rose/35` | Forzar `/85` restaba 15 puntos al placeholder; el stop sólido se mantiene |
| `SelectorPresentacion` | `border-glass/60`; normal `bg-glass/35`; hover `bg-glass/60`; seleccionada `bg-primary-light/55` | Conserva la separación entre no seleccionada, hover y seleccionada |
| `SelectorColor` | normal `border-glass/60 bg-glass/45`; hover `bg-glass/70`; swatch activo `border-glass/80`; fallback `bg-glass/60` | Evita que el redondeo automático lave la pill en reposo/hover y mantiene distintos los estados |
| `Checkout` | opción no seleccionada `bg-glass/45`; opción/ punto seleccionados `bg-primary-light/35`; punto no seleccionado `bg-glass/60`; caja resumen `bg-primary-light/25` | Conserva el aspecto y la distinción seleccionado/no seleccionado |
| `BarraCompraMovil` | `border-glass/60`; `from-primary-light/95 via-glass/95 to-gradient-rose/15` | Barra fija con borde y degradado casi blanco; valores concretos para no perder el aspecto |
| `Promotions` | sección `from-glass/25 via-glass/10 to-glass/5`; badges `bg-glass/25` | Al subirlos a `/85` y `/60` se veían demasiado blancos; se restauró el cristal suave |
| `Navbar` / `onBrand` | buscador y Admin en reposo `bg-glass/10`; Admin hover `bg-ink/15`; usuario `bg-ink/15 hover:bg-ink/25`; menú móvil hover/activo `bg-glass/10`; `Button onBrand` `hover:bg-ink/30` | Mantener contraste AA del blanco sobre el degradado y estados normal/hover distintos sin subir el fondo blanco |
| `Card` · `solid`, `danger`, `warning` | `border-neutral-line`; `border-danger-light/60 bg-danger-surface/90`; `border-warning-border/60 bg-warning-surface/90` | Bordes/estados semánticos ya tokenizados; no forman parte de la escala glass |

## 6. Contraste

### Pares aprobados (referencia)

| Texto | Fondo | Contraste |
|---|---|---:|
| `ink` | `page-bg` / `primary-light` / blanco | 13.44 / 15.35 / 18.56 ✅ |
| `muted-strong` | `page-bg` `#e2d6f8` / `primary-light` / blanco | 5.15 / 5.88 / 7.11 ✅ |
| `muted-strong` | tarjetas glass (rango) | 4.39–6.80 ⚠️ mínimo 4.39 en esquina rosa `#d7c3f0` |
| `primary-dark` | `primary-light` / tarjeta glass / `page-bg` / blanco | 7.44 / 7.86 / 6.52 / 9.00 ✅ |
| Blanco sólido (`text-white`) | degradado `brand-surface → gradient-rose` | 6.40 (inicio) → 4.65 (extremo) ✅ |
| Blanco sólido | `primary` / `primary-dark` | 5.14 / 9.00 ✅ |
| Blanco sólido | `secondary-strong` / `secondary-strong-hover` | 6.04 / 7.88 ✅ |
| `whatsapp-text` `#052e16` | `whatsapp` / `whatsapp-hover` | 7.52 / 6.09 ✅ |
| `success-text` / `danger-text` / `warning-text` / `info-text` sobre su `surface` | Alert/Badge | ≥6.8 ✅ |

### Combinaciones prohibidas

| Combinación | Contraste | Nota |
|---|---:|---|
| `text-white` sobre `secondary` `#ff5fa3` | 2.83 ❌ | Usar `secondary-strong` o `text-ink` |
| `text-secondary` como texto sobre `page-bg` | 2.69 ❌ | Usar `secondary-strong` |
| `text-primary` sobre `primary-light` / tarjeta glass | 4.25 / 4.49 ❌ | Usar `primary-dark` |
| Opacidades `<70` en texto (`text-primary-dark/60`, `text-muted/…`) | ≤3.27 ❌ | Usar tokens sólidos; `primary-dark/70` solo como icono |
| `text-white/80` o `/90` sobre degradado de marca | 3.58 / 4.09 ❌ en el extremo | Usar `text-white` sólido; el extremo actual `#9b57c0` da 4.65 |
| `text-white` sobre `whatsapp` | 1.98 ❌ | Usar `text-whatsapp-text` |
| `text-muted` sobre fondo oscuro admin | 3.18 ❌ | Pendiente `--color-muted-on-dark` |

## 7. Cómo cambiar un color

1. **`src/styles/tokens.css`**: editar los canales RGB (`R G B`) de la variable `--color-*`. Los tokens nuevos se declaran aquí.
2. **`tailwind.config.js`**: mapear cada token a `rgb(var(--color-…) / <alpha-value>)` (imprescindible para `/20`, `/70`, etc.). Añadir claves anidadas solo si se crean variantes (`hover`, `strong`, `surface`, etc.).
3. **`src/styles/tokens.ts`**: actualizar `PALETA` si el cambio afecta al canvas de compartir. Mapeo actual: `fondo ↔ primary-light`, `banda ↔ primary-dark`, `acento ↔ secondary`, `tinta ↔ ink`, `blanco ↔ surface`; `textoSecundario` (`#3D2A6B`) y `neutro` (`#C9B6F2`) son valores fijos del canvas.
4. **`scripts/check-tokens.mjs`**: actualizar `coloresEsperadosCss` si cambia cualquiera de los tokens validados: marca (`secondary-strong`, `secondary-strong-hover`, `brand-surface`, `gradient-rose`), superficie (`page-bg`), texto (`muted`, `muted-strong`), WhatsApp (`whatsapp`, `whatsapp-hover`, `whatsapp-text`), estados (`success`, `danger`, `warning`, `info` con todas sus variantes) y `neutral-*`. También actualizar los mapeos de `PALETA`/fijos si cambian.
5. **Validar**: `npm run check:tokens` o `npm run lint` (lo incluye: `eslint . && npm run check:tokens`) y `npm run build`. Si hay desvío, el script indica variable, esperado y encontrado.

## 8. `theme-color`

`index.html` usa `<meta name="theme-color" content="#863bff">`. El atributo `content` no admite variables CSS: debe actualizarse a mano si cambia `--color-primary`. `check:tokens` compara el meta contra `--color-primary` y falla si difieren.

## 9. Pendientes conocidos

| Tema | Situación actual | Propuesta / estado |
|---|---|---|
| Helper de `Input` oscuro en admin | `text-muted` `#6b5fa0` sobre `#111827` = **3.18:1** (2.64 sobre `#1f2937`) | No tocado; crear después `--color-muted-on-dark: 179 168 209` (`#b3a8d1`): 7.97 / 6.60 / 4.63 sobre gray-900/800/700 |
| `Modal` compartido (4d) | Sigue fuera de la escala glass: `surface="dark"` con `gray-*`, borde claro `border-white/55` | Pendiente 4d; unificar tokens sin romper los 11 modales admin |
| Esquina rosa de `Card` `highlight`/`elevated` | `text-muted-strong` sobre `#d7c3f0` = **4.39:1** (0.11 bajo AA) | Revisar en diseño; no cambiar el token sin decisión |
| Buscador Navbar en foco | Texto blanco sólido sobre `glass/15` en el borde derecho = **4.45:1** (0.05 bajo AA); placeholder 4.68:1 | Borde de 0.05; revisar si se ajusta el foco |
| Admin oscuro heredado | Varias clases `gray-*`/`red-*` en el panel admin | Fuera del alcance público; no añadir más |
| `--shadow-secondary` | Conserva `rgba(255, 95, 163, 0.5)` aunque el botón use `secondary-strong` | Unificar la sombra con el token berry si se desea |
| Canvas | `PALETA.textoSecundario` (`#3D2A6B`) y `PALETA.neutro` (`#C9B6F2`) no tienen variable en `tokens.css` | Mantener sincronizados vía `check:tokens` |

## 10. Variantes de `Button`

| Variante | Cuándo usarla | Dónde NO / nota |
|---|---|---|
| `primary` | Acción principal en fondos claros/glass (enviar, comprar, continuar) | Evitar sobre el degradado de marca; ahí usar `onBrand`, `dangerSoft` o un estilo propio con tokens |
| `secondary` | Acción neutra (cancelar, volver, paginar, editar) | Es alias exacto de `light` (`bg-neutral-bg-soft text-neutral-text hover:bg-neutral-bg-hover`); no sobre degradado de marca |
| `light` | Alias de `secondary`; misma apariencia | Igual que `secondary` |
| `outline` | Acción secundaria con borde sobre fondo claro | Sobre lila/glass, forzar `text-primary-dark` (no `text-primary`) |
| `ghost` | Acción de baja jerarquía sobre fondo claro (iconos, cerrar, cancelar) | No sobre degradado de marca (usar `onBrand`); su hover neutro no se lee con icono blanco |
| `glass` | Controles flotantes sobre imagen/glass (flechas de galería, “Comprar ahora”) | Texto `primary-dark`; no usar sobre degradado de marca |
| `gray` | Acción neutra sólida (`bg-neutral text-white`) | No confundir con acción principal de marca |
| `success` | Confirmar, activar o guardar cambios | No usar para cancelar o acciones destructivas |
| `warning` | Acción de precaución o desactivar (p. ej. “Desactivar” en admin) | No usar para éxito ni como acción principal neutra |
| `danger` | Acción destructiva sobre fondo claro/neutro (eliminar, cerrar sesión en Perfil, confirmar borrado) | En el degradado de marca usar `dangerSoft` para la versión suave |
| `whatsapp` | Únicamente acción de WhatsApp (`border-whatsapp bg-whatsapp text-whatsapp-text hover:bg-whatsapp-hover`) | No usar texto blanco ni para éxitos genéricos |
| `onBrand` | **Solo sobre degradado de marca** (Navbar “Cerrar sesión” escritorio): transparente, texto blanco, `hover:bg-ink/30` | Nunca sobre blanco, glass o fondos claros |
| `dangerSoft` | Acción destructiva **sobre fondo de marca** (Navbar “Cerrar sesión” móvil) o superficie clara de peligro: `bg-danger-surface text-danger-text hover:bg-danger-border` | No usar como CTA principal ni sobre fondos oscuros sin revisar contraste |

## 11. `strongPlaceholder` en `Input` y `Textarea`

- Prop booleana (`strongPlaceholder = false` por defecto) en `components/ui/Input/Input.jsx` y `components/ui/Textarea/Textarea.jsx`.
- **Obligatoria en formularios públicos claros**: activa `placeholder-neutral` (`#6b7280`, 4.83:1 sobre blanco) en vez del heredado `placeholder-neutral-icon` (`#9ca3af`, 2.54:1).
- **Dónde está activa hoy:** `Checkout.jsx` en 5 `Input` (`Nombre de contacto`, `Celular (WhatsApp)`, `Zona`, `Dirección`, `Referencia (opcional)`) y 1 `Textarea` (`Notas (opcional)`); `Perfil.jsx` en 3 `Input` de edición (`Nombre`, `Apellido`, `Teléfono`).
- **No se usa en Input `tone="glass"`**: ese branch usa `placeholder-muted-strong` (`#5c4f8c`).
- **Admin:** no la pasa; el valor por defecto `false` conserva `placeholder-neutral-icon` en inputs/textareas claros del admin. Las ramas `dark` usan `placeholder-gray-400`. No añadir `strongPlaceholder` en formularios admin.
- Si añades un `Input` o `Textarea` claro en público, añade `strongPlaceholder`.

## 12. Guía rápida de decisión

1. **Texto principal / títulos:** `text-ink`.
2. **Texto secundario / ayuda:** `text-muted-strong` en público; `text-muted` solo en `dark` del admin.
3. **Precio o total:** `text-primary-dark`.
4. **Error:** texto `text-danger-strong` en claro/glass o `text-danger-light` en `dark`; borde `border-danger`; bloque `bg-danger-surface text-danger-text border-danger-border`.
5. **Éxito:** texto `text-success-text` sobre `bg-success-surface`; badge `bg-success-surface-strong text-success-text`.
6. **Fondo de tarjeta:** `Card` glass (escala glass) o `bg-surface` si es sólida; nunca `bg-gray-*` ni hex.
7. **Borde:** neutro `border-neutral-border` / `border-neutral-line`; glass `border-glass/35`–`border-glass/50`; estado `border-<estado>-border`.
8. **Enlace sobre blanco:** `text-primary hover:text-primary-dark`.
9. **Enlace sobre lila o glass:** `text-primary-dark` (nunca `text-primary`).
10. **Acción destructiva sobre degradado de marca:** `Button variant="dangerSoft"`; **acción neutra sobre degradado:** `variant="onBrand"` (solo icono/texto blanco).
