import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const rutas = {
  css: resolve(root, 'src/styles/tokens.css'),
  ts: resolve(root, 'src/styles/tokens.ts'),
  html: resolve(root, 'index.html'),
}

const errores = []

const leerArchivo = (ruta) => {
  try {
    return readFileSync(ruta, 'utf-8')
  } catch (error) {
    errores.push(`No se pudo leer ${ruta}: ${error.message}`)
    return ''
  }
}

const normalizarHex = (valor) => {
  if (typeof valor !== 'string') return null
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(valor.trim())
  if (!match) return null
  const hex = match[1].toLowerCase()
  const completo = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex
  return `#${completo}`
}

const canalesRgbAHex = (valor) => {
  const match = /^(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})$/.exec(valor.trim())
  if (!match) return null
  const canales = match.slice(1, 4).map(Number)
  if (canales.some((canal) => canal < 0 || canal > 255)) return null
  return `#${canales.map((canal) => canal.toString(16).padStart(2, '0')).join('')}`
}

const leerVariablesCss = (css) => {
  const variables = new Map()
  for (const match of css.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    variables.set(`--${match[1]}`, match[2].trim())
  }
  return variables
}

const leerPaleta = (ts) => {
  const bloque = /export\s+const\s+PALETA\s*=\s*\{([\s\S]*?)\}\s*(?:as\s+const)?\s*;/.exec(ts)
  if (!bloque) return null
  const paleta = {}
  for (const match of bloque[1].matchAll(/([a-zA-Z0-9_]+)\s*:\s*['"]([^'"]+)['"]/g)) {
    paleta[match[1]] = match[2]
  }
  return paleta
}

const leerThemeColor = (html) => {
  for (const etiqueta of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (!/\bname\s*=\s*["']theme-color["']/i.test(etiqueta)) continue
    const content = /\bcontent\s*=\s*["']([^"']+)["']/i.exec(etiqueta)
    if (content) return content[1]
  }
  return null
}

const css = leerArchivo(rutas.css)
const ts = leerArchivo(rutas.ts)
const html = leerArchivo(rutas.html)

const variables = leerVariablesCss(css)
const paleta = leerPaleta(ts)
if (!paleta) {
  errores.push('No se encontró "export const PALETA = { ... }" en src/styles/tokens.ts')
}

const colorDesdeCss = (variable) => {
  const valor = variables.get(variable)
  if (valor === undefined) {
    errores.push(`Falta la variable ${variable} en src/styles/tokens.css`)
    return null
  }
  const hex = canalesRgbAHex(valor)
  if (!hex) {
    errores.push(`${variable} en src/styles/tokens.css debe usar tres canales RGB (p. ej. "134 59 255"); encontrado "${valor}"`)
    return null
  }
  return hex
}

const coloresEsperadosCss = [
  { variable: '--color-secondary-strong', esperado: '#be185d' },
  { variable: '--color-secondary-strong-hover', esperado: '#9d174d' },
  { variable: '--color-brand-surface', esperado: '#6d3fd1' },
  { variable: '--color-gradient-rose', esperado: '#9b57c0' },
  { variable: '--color-page-bg', esperado: '#e2d6f8' },
  { variable: '--color-muted', esperado: '#6b5fa0' },
  { variable: '--color-muted-strong', esperado: '#5c4f8c' },
  { variable: '--color-whatsapp', esperado: '#25d366' },
  { variable: '--color-whatsapp-hover', esperado: '#1ebe5d' },
  { variable: '--color-whatsapp-text', esperado: '#052e16' },
  { variable: '--color-success', esperado: '#16a34a' },
  { variable: '--color-success-hover', esperado: '#15803d' },
  { variable: '--color-success-surface', esperado: '#f0fdf4' },
  { variable: '--color-success-surface-strong', esperado: '#dcfce7' },
  { variable: '--color-success-border', esperado: '#bbf7d0' },
  { variable: '--color-success-text', esperado: '#166534' },
  { variable: '--color-danger', esperado: '#dc2626' },
  { variable: '--color-danger-hover', esperado: '#b91c1c' },
  { variable: '--color-danger-strong', esperado: '#b91c1c' },
  { variable: '--color-danger-light', esperado: '#fca5a5' },
  { variable: '--color-danger-surface', esperado: '#fef2f2' },
  { variable: '--color-danger-surface-strong', esperado: '#fee2e2' },
  { variable: '--color-danger-border', esperado: '#fecaca' },
  { variable: '--color-danger-text', esperado: '#991b1b' },
  { variable: '--color-warning', esperado: '#b45309' },
  { variable: '--color-warning-hover', esperado: '#92400e' },
  { variable: '--color-warning-surface', esperado: '#fffbeb' },
  { variable: '--color-warning-surface-strong', esperado: '#fef3c7' },
  { variable: '--color-warning-border', esperado: '#fde68a' },
  { variable: '--color-warning-text', esperado: '#92400e' },
  { variable: '--color-info', esperado: '#3b82f6' },
  { variable: '--color-info-hover', esperado: '#2563eb' },
  { variable: '--color-info-surface', esperado: '#eff6ff' },
  { variable: '--color-info-surface-strong', esperado: '#dbeafe' },
  { variable: '--color-info-border', esperado: '#bfdbfe' },
  { variable: '--color-info-text', esperado: '#1e40af' },
  { variable: '--color-neutral-bg', esperado: '#f9fafb' },
  { variable: '--color-neutral-bg-soft', esperado: '#f3f4f6' },
  { variable: '--color-neutral-bg-hover', esperado: '#e5e7eb' },
  { variable: '--color-neutral-line', esperado: '#e5e7eb' },
  { variable: '--color-neutral-border', esperado: '#d1d5db' },
  { variable: '--color-neutral-icon', esperado: '#9ca3af' },
  { variable: '--color-neutral', esperado: '#6b7280' },
  { variable: '--color-neutral-hover', esperado: '#4b5563' },
  { variable: '--color-neutral-text-soft', esperado: '#374151' },
  { variable: '--color-neutral-text', esperado: '#1f2937' },
  { variable: '--color-neutral-text-strong', esperado: '#111827' },
]

for (const { variable, esperado } of coloresEsperadosCss) {
  const encontrado = colorDesdeCss(variable)
  if (encontrado && encontrado !== esperado) {
    errores.push(`${variable} fuera de paleta: esperado ${esperado} (tokens.css), encontrado ${encontrado}`)
  }
}

const compararPaletaConCss = [
  { clave: 'fondo', variable: '--color-primary-light' },
  { clave: 'banda', variable: '--color-primary-dark' },
  { clave: 'acento', variable: '--color-secondary' },
  { clave: 'tinta', variable: '--color-ink' },
  { clave: 'blanco', variable: '--color-surface' },
]

if (paleta) {
  for (const { clave, variable } of compararPaletaConCss) {
    const esperado = colorDesdeCss(variable)
    const encontradoCrudo = paleta[clave]
    const encontrado = normalizarHex(encontradoCrudo)
    if (encontradoCrudo === undefined) {
      errores.push(`PALETA.${clave} falta en src/styles/tokens.ts: esperado ${esperado ?? `el valor de ${variable}`}, encontrado ausente`)
    } else if (!encontrado) {
      errores.push(`PALETA.${clave} no es un hex válido: esperado ${esperado ?? `el valor de ${variable}`}, encontrado "${encontradoCrudo}"`)
    } else if (esperado && encontrado !== esperado) {
      errores.push(`PALETA.${clave} difiere de ${variable}: esperado ${esperado} (tokens.css), encontrado ${encontrado} (tokens.ts)`)
    }
  }

  const coloresFijos = [
    { clave: 'textoSecundario', esperado: '#3d2a6b' },
    { clave: 'neutro', esperado: '#c9b6f2' },
  ]
  for (const { clave, esperado } of coloresFijos) {
    const encontradoCrudo = paleta[clave]
    const encontrado = normalizarHex(encontradoCrudo)
    if (encontradoCrudo === undefined) {
      errores.push(`PALETA.${clave} falta en src/styles/tokens.ts: esperado ${esperado}, encontrado ausente`)
    } else if (encontrado !== esperado) {
      errores.push(`PALETA.${clave}: esperado ${esperado}, encontrado ${encontrado ?? `"${encontradoCrudo}"`}`)
    }
  }
}

const primaryHex = colorDesdeCss('--color-primary')
const themeColor = leerThemeColor(html)
if (themeColor === null) {
  errores.push(`No se encontró <meta name="theme-color"> en index.html: esperado ${primaryHex ?? 'el valor de --color-primary'}, encontrado ausente`)
} else {
  const themeHex = normalizarHex(themeColor)
  if (primaryHex && themeHex !== primaryHex) {
    errores.push(`meta theme-color en index.html difiere de --color-primary: esperado ${primaryHex} (tokens.css), encontrado ${themeHex ?? `"${themeColor}"`}`)
  } else if (!themeHex) {
    errores.push(`meta theme-color en index.html no es un hex válido: esperado ${primaryHex ?? 'el valor de --color-primary'}, encontrado "${themeColor}"`)
  }
}

if (errores.length > 0) {
  console.error(`✖ check:tokens encontró ${errores.length} problema(s):`)
  for (const error of errores) console.error(`  - ${error}`)
  process.exit(1)
}

console.log('✔ Tokens sincronizados: PALETA (tokens.ts) ↔ tokens.css y theme-color ↔ --color-primary')
