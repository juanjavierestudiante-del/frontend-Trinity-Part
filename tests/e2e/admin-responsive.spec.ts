import { expect, test, type Page } from 'playwright/test'
import { interceptarApi, manejarSesion, responder } from './support/api'

const admin = { id_usuario: 1, nombre: 'Admin', apellido: null, email: 'admin@example.test', telefono: '+59170000000', avatarUrl: null, rol: 'ADMIN', estado: 'Activo', emailVerificado: true, telefonoVerificado: false }

const producto = {
  idProducto: 1,
  idCategoria: 1,
  idAtributoPrincipal: null,
  idListaPrincipal: null,
  nombre: 'Producto de prueba con nombre largo',
  slug: 'producto-prueba',
  descripcionCorta: null,
  descripcion: null,
  destacado: false,
  rating: null,
  metaTitulo: null,
  metaDescripcion: null,
  estado: 'Activo',
  motivoDesactivacion: null,
  idUsuarioDesactivo: null,
  fechaDesactivacion: null,
  fechaRegistro: '2026-01-01T00:00:00.000Z',
  fechaActualizacion: '2026-01-01T00:00:00.000Z',
  fechaPublicacion: null,
  categoria: { idCategoria: 1, nombre: 'Globos', slug: 'globos' },
  atributoPrincipal: null,
}

const filaInventario = {
  idVariante: 1,
  producto: 'Producto de prueba con nombre largo',
  sku: 'SKU-PRUEBA-001',
  marca: 'Marca',
  stockActual: 5,
  stockMinimo: 2,
  stockMaximo: 10,
  estado: 'Activo',
}

const categoria = {
  idCategoria: 1,
  nombre: 'Categoría de prueba',
  slug: 'categoria-prueba',
  estado: 'Activo',
  subcategorias: [],
}

async function preparar(page: Page) {
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true
    if (ruta.endsWith('/admin/productos') && metodo === 'GET') {
      await responder(route, { data: [producto], meta: { page: 1, limit: 20, total: 1 } })
      return true
    }
    if (ruta.endsWith('/admin/inventario') && metodo === 'GET') {
      await responder(route, { items: [filaInventario], total: 1, page: 1, limit: 20, totalPages: 1 })
      return true
    }
    if (ruta.endsWith('/admin/inventario/alertas') && metodo === 'GET') {
      await responder(route, [])
      return true
    }
    if (ruta.endsWith('/admin/categorias') && metodo === 'GET') {
      await responder(route, { data: [categoria] })
      return true
    }
    if (ruta.endsWith('/admin/atributos') && metodo === 'GET') {
      await responder(route, { data: [] })
      return true
    }
    if (ruta.endsWith('/admin/marcas') && metodo === 'GET') {
      await responder(route, { data: [] })
      return true
    }
    return false
  })
}

for (const viewport of [{ width: 320, height: 800 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 430, height: 932 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 1366, height: 768 }]) {
  test(`admin conserva un viewport usable en ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await preparar(page)
    for (const route of ['/admin/productos', '/admin/productos/nuevo', '/admin/inventario', '/admin/categorias', '/admin/categorias/nueva']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' })
      expect(new URL(page.url()).pathname).toBe(route)
      await expect(page.locator('#admin-main')).toBeVisible()
      await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true)
    }
  })
}

test('el menú admin abre, se cierra al navegar y responde a Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await preparar(page)
  await page.goto('/admin/productos', { waitUntil: 'domcontentloaded' })
  expect(new URL(page.url()).pathname).toBe('/admin/productos')
  const menu = page.getByRole('button', { name: 'Abrir menú de administración' })
  await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  await page.getByRole('link', { name: /Inventario/i }).click()
  await expect(page).toHaveURL(/\/admin\/inventario$/)
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
})
