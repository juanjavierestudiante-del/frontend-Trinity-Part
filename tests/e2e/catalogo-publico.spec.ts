import { expect, test, type Page } from 'playwright/test';
import type {
  ListaPrecioProductoPublica,
  PrecioPresentacionPublica,
  PresentacionProductoPublica,
  ProductoPublicoDetalle,
  ProductoPublicoListado,
  VarianteProductoPublica,
} from '../../src/types/catalogo.types';

const API = 'http://localhost:3000';

const categoria = { idCategoria: 1, nombre: 'Globos', slug: 'globos', imagenUrl: null, subcategorias: [] };

const presentacion = (
  idPresentacion: number,
  nombre: string,
  minimo: number,
  salto: number,
  principal = idPresentacion === 1,
): PresentacionProductoPublica => ({
  idPresentacion,
  nombre,
  unidadesReferencia: 1,
  salto,
  minimo,
  principal,
  orden: idPresentacion,
});

const precio = (
  idPresentacion: number,
  precioUnitario: string | null,
  precioReferencia: string | null,
  disponible = true,
): PrecioPresentacionPublica => ({ idPresentacion, precioUnitario, precioReferencia, disponible });

const lista = (
  idListaPrecio: number,
  nombre: string,
  precios: PrecioPresentacionPublica[],
  esPrincipal = false,
): ListaPrecioProductoPublica => ({ idListaPrecio, nombre, orden: idListaPrecio, esPrincipal, precios });

const variante = (
  idVariante: number,
  valor: VarianteProductoPublica['valor'],
  stockActual: number,
  idListaPrecio: number,
): VarianteProductoPublica => ({ idVariante, sku: `SKU-${idVariante}`, idListaPrecio, valor, stockActual, imagenes: [] });

const listado = (overrides: Partial<ProductoPublicoListado> = {}): ProductoPublicoListado => ({
  idProducto: 1,
  slug: 'producto-de-lista',
  nombre: 'Producto de lista',
  descripcionCorta: 'Fixture de catálogo.',
  destacado: false,
  rating: null,
  categoria,
  imagenes: [],
  presentaciones: [presentacion(1, 'Unidad', 1, 1)],
  precioUnitarioDesde: '0.23',
  ...overrides,
});

const detalle = (overrides: Partial<ProductoPublicoDetalle> = {}): ProductoPublicoDetalle => ({
  ...listado(),
  descripcion: 'Descripción de fixture.',
  variantes: [variante(1, null, 100, 1)],
  listasPrecio: [lista(1, 'Principal', [precio(1, '0.23', '0.23')], true)],
  ...overrides,
});

const responderApi = async (page: Page, producto: ProductoPublicoDetalle) => {
  await page.route(`${API}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;

    if (path.endsWith('/auth/refresh')) return route.fulfill({ status: 401, json: { message: 'Sin sesión' } });
    if (path.endsWith('/categorias')) return route.fulfill({ json: { data: [categoria] } });
    if (path.endsWith('/carrito/count')) return route.fulfill({ json: { count: 0, unidades: 0 } });
    if (path.endsWith(`/productos/${producto.slug}`) && request.method() === 'GET') {
      return route.fulfill({ json: { data: producto } });
    }

    return route.fulfill({ status: 404, json: { error: 'Fixture sin ruta' } });
  });
};

const abrirProducto = async (page: Page, producto: ProductoPublicoDetalle) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await responderApi(page, producto);
  await page.goto(`/productos/${producto.slug}`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();
};

test('el listado lee {data, meta} y pagina con el total del servidor', async ({ page }) => {
  const productos = [
    listado({ idProducto: 1, slug: 'globo-metalizado', nombre: 'Globo metalizado' }),
    listado({ idProducto: 2, slug: 'globo-cromado', nombre: 'Globo cromado' }),
  ];

  await page.route(`${API}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;

    if (path.endsWith('/auth/refresh')) return route.fulfill({ status: 401, json: { message: 'Sin sesión' } });
    if (path.endsWith('/categorias')) return route.fulfill({ json: { data: [categoria] } });
    if (path.endsWith('/carrito/count')) return route.fulfill({ json: { count: 0, unidades: 0 } });
    if (path.endsWith('/productos') && request.method() === 'GET') {
      return route.fulfill({ json: { data: productos, meta: { page: 1, limit: 2, total: 5 } } });
    }

    return route.fulfill({ status: 404, json: { error: 'Fixture sin ruta' } });
  });

  await page.goto('/catalogo', { waitUntil: 'domcontentloaded' });

  await expect(page.getByText('5 productos')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Globo metalizado', level: 3 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Globo cromado', level: 3 })).toBeVisible();
  await expect(page.getByText('Desde Bs. 0.23')).toHaveCount(2);
  await expect(page.getByRole('button', { name: '1', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('button', { name: '3', exact: true })).toBeVisible();
});

test('la PDP muestra "Presentación única" para un color neutro y respeta el flag de compra', async ({ page }) => {
  const producto = detalle({ slug: 'producto-neutro', nombre: 'Producto neutro' });
  await abrirProducto(page, producto);

  await expect(page.locator('aside').getByText('Presentación única').first()).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Color' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Precio del producto' }).getByText('Bs. 0.23', { exact: true })).toBeVisible();

  const deshabilitada = page.getByRole('button', { name: 'Compra disponible próximamente' });
  if (await deshabilitada.count()) {
    await expect(deshabilitada).toBeDisabled();
  } else {
    await expect(page.getByRole('button', { name: 'Agregar al carrito' })).toBeEnabled();
  }
});

test('la PDP muestra el swatch y cambia de lista de precios según el color', async ({ page }) => {
  const producto = detalle({
    slug: 'producto-colores',
    nombre: 'Producto con colores',
    variantes: [
      variante(1, { idValor: 1, valor: 'Rojo', visualValue: '#e11d48' }, 100, 1),
      variante(2, { idValor: 2, valor: 'Verde', visualValue: '#16a34a' }, 100, 2),
    ],
    listasPrecio: [
      lista(1, 'Principal', [precio(1, '0.23', '23')], true),
      lista(2, 'Mayorista', [precio(1, '0.18', '18')]),
    ],
  });

  await abrirProducto(page, producto);

  const rojo = page.getByRole('radio', { name: 'Rojo' });
  await expect(rojo).toHaveAttribute('aria-checked', 'true');
  await expect(rojo.locator('span[aria-hidden="true"]')).toHaveCSS('background-color', 'rgb(225, 29, 72)');
  await expect(page.getByRole('region', { name: 'Precio del producto' }).getByText('Bs. 0.23', { exact: true })).toBeVisible();
  await expect(page.getByText('Lista de precios: Principal').first()).toBeVisible();

  const verde = page.getByRole('radio', { name: 'Verde' });
  await expect(verde.locator('span[aria-hidden="true"]')).toHaveCSS('background-color', 'rgb(22, 163, 74)');
  await verde.click();

  await expect(verde).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('region', { name: 'Precio del producto' }).getByText('Bs. 0.18', { exact: true })).toBeVisible();
  await expect(page.getByText('Lista de precios: Mayorista').first()).toBeVisible();
});

test('la cantidad respeta mínimo y salto, y el total sube a la décima', async ({ page }) => {
  const producto = detalle({
    slug: 'producto-por-docena',
    nombre: 'Producto por docena',
    presentaciones: [presentacion(1, 'Docena', 6, 6)],
    variantes: [variante(1, null, 25, 1)],
    listasPrecio: [lista(1, 'Principal', [precio(1, '1.13', '6.78')], true)],
  });

  await abrirProducto(page, producto);

  const cantidad = page.getByRole('textbox', { name: 'Cantidad en unidades físicas' });
  await expect(cantidad).toHaveValue('6');
  await expect(page.getByText('Mínimo 6 · Paso 6 · Máximo 24').first()).toBeVisible();
  await expect(page.getByText('Total: Bs. 6.80')).toBeVisible();

  await page.getByRole('button', { name: 'Aumentar cantidad' }).click();
  await expect(cantidad).toHaveValue('12');
  await expect(page.getByText('Total: Bs. 13.60')).toBeVisible();

  await cantidad.fill('25');
  await cantidad.blur();
  await expect(cantidad).toHaveValue('24');
  await expect(page.getByText('Total: Bs. 27.20')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aumentar cantidad' })).toBeDisabled();
});

test('con precio no disponible se muestra el mensaje y la compra queda bloqueada', async ({ page }) => {
  const producto = detalle({
    slug: 'producto-no-disponible',
    nombre: 'Producto no disponible',
    listasPrecio: [lista(1, 'Principal', [precio(1, null, null, false)], true)],
  });

  await abrirProducto(page, producto);

  await expect(page.locator('aside').getByText('No disponible para este color').first()).toBeVisible();
  await expect(page.getByRole('radio', { name: /Unidad/ })).toContainText('No disponible para este color');
  await expect(page.getByRole('button', { name: 'No disponible para este color' })).toBeDisabled();
  await expect(page.getByRole('textbox', { name: 'Cantidad en unidades físicas' })).toBeDisabled();
});
