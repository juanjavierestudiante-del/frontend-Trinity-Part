import { expect, test } from 'playwright/test';
import type {
  ProductoPublicoDetalle,
  ProductoPublicoListado,
} from '../../src/types/catalogo.types';

const API = 'http://localhost:3000';
const categoria = { idCategoria: 1, nombre: 'Globos', slug: 'globos', imagenUrl: null, subcategorias: [] };

const listado = (id: number): ProductoPublicoListado => ({
  idProducto: id,
  slug: `producto-${id}`,
  nombre: `Producto ${id}`,
  descripcionCorta: 'Fixture de scroll.',
  destacado: false,
  rating: null,
  categoria,
  imagenes: [{ idImagen: id, url: `https://res.cloudinary.com/demo/image/upload/v1/producto-${id}.jpg`, principal: true, orden: 1 }],
  presentaciones: [
    { idPresentacion: 1, nombre: 'Unidad', unidadesReferencia: 1, salto: 1, minimo: 1, principal: true, orden: 1 },
  ],
  precioUnitarioDesde: '10.00',
});

const detalle = (id: number): ProductoPublicoDetalle => ({
  ...listado(id),
  descripcion: 'Descripción de fixture.',
  variantes: [
    {
      idVariante: 1,
      sku: 'SKU-1',
      idListaPrecio: 1,
      valor: null,
      stockActual: 100,
      imagenes: [],
    },
  ],
  listasPrecio: [
    {
      idListaPrecio: 1,
      nombre: 'Principal',
      orden: 1,
      esPrincipal: true,
      precios: [
        { idPresentacion: 1, precioUnitario: '10.00', precioReferencia: '10.00', disponible: true },
      ],
    },
  ],
});

const productos = Array.from({ length: 12 }, (_, index) => listado(index + 1));

test('al entrar a un producto se ve arriba y al volver al catálogo se restaura la posición', async ({ page }) => {
  await page.route(`${API}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;

    if (path.endsWith('/auth/refresh')) return route.fulfill({ status: 401, json: { message: 'Sin sesión' } });
    if (path.endsWith('/categorias')) return route.fulfill({ json: { data: [categoria] } });
    if (path.endsWith('/carrito/count')) return route.fulfill({ json: { count: 0, unidades: 0 } });
    if (path === '/productos' && request.method() === 'GET') {
      return route.fulfill({ json: { data: productos, meta: { page: 1, limit: 12, total: 12 } } });
    }
    const coincidencia = path.match(/^\/productos\/producto-(\d+)$/);
    if (coincidencia && request.method() === 'GET') {
      return route.fulfill({ json: { data: detalle(Number(coincidencia[1])) } });
    }
    return route.fulfill({ status: 404, json: { error: 'Fixture sin ruta' } });
  });
  await page.route('https://res.cloudinary.com/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect width="800" height="1000" fill="#ddd6fe"/></svg>',
    }),
  );

  for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/catalogo', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('12 productos')).toBeVisible();

    const enlaceProducto = page.getByRole('link', { name: /Producto 12/ }).last();
    await enlaceProducto.scrollIntoViewIfNeeded();
    const posicionCatalogo = await page.evaluate(() => Math.round(window.scrollY));
    expect(posicionCatalogo).toBeGreaterThan(300);

    await enlaceProducto.click();
    await expect(page.getByRole('heading', { name: 'Producto 12', level: 1 })).toBeVisible();
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(0);
    await expect(page.locator('section[aria-label^="Galería"] img').first()).toBeVisible();

    await page.goBack();
    await expect(page.getByText('12 productos')).toBeVisible();
    await expect.poll(async () => {
      const actual = await page.evaluate(() => Math.round(window.scrollY));
      return Math.abs(actual - posicionCatalogo) <= 4;
    }).toBe(true);
  }
});
