import { expect, test, type Page } from 'playwright/test';

const admin = { id_usuario: 1, nombre: 'Admin', apellido: null, email: 'admin@example.test', telefono: null, avatarUrl: null, rol: 'ADMIN', estado: 'Activo', emailVerificado: true, telefonoVerificado: false };

async function preparar(page: Page, fallo = false, paginas = 1) {
  let stock = 2000;
  let maximo: number | null = 3000;
  const escrituras: Array<{ method: string; body: Record<string, unknown> }> = [];
  let lecturas = 0;
  const fila = () => ({ idProducto: 1, producto: 'Globo Cromado 12 Pulgadas', productoInfo: { idProducto: 1, nombre: 'Globo Cromado 12 Pulgadas' }, idVariante: 2,
    sku: 'GLO-CRO-DOR-SKU-LARGO-001', marca: 'Trinity', unidad: 'LEGACY', estado: 'Activo', tieneRegistro: true,
    atributoPrincipal: { nombre: 'Color', valor: 'Dorado' }, stockActual: stock, stockMinimo: 100, stockMaximo: maximo,
    inventario: { stockActual: stock, stockMinimo: 100, stockMaximo: maximo },
    presentaciones: [{ idPresentacion: 1, nombre: 'Pack x50', cantidadBase: 50, principal: true, disponible: Math.floor(stock / 50) },
      { idPresentacion: 2, nombre: 'Unidad', cantidadBase: 1, principal: false, disponible: stock }],
  });
  await page.route('**/api/**', async route => {
    const req = route.request(); const path = new URL(req.url()).pathname;
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { usuario: admin } });
    if (path.endsWith('/admin/inventario') && req.method() === 'GET') { lecturas++; return route.fulfill({ json: { items: [fila()], total: paginas === 1 ? 1 : paginas * 20, page: Number(new URL(req.url()).searchParams.get('page') ?? 1), limit: 20, totalPages: paginas } }); }
    if (path.endsWith('/inventario/alertas')) return route.fulfill({ json: [] });
    if (path.endsWith('/historial')) return route.fulfill({ json: [{ idMovimiento: 1, tipo: 'Salida', cantidad: 120, stockAnterior: 2500, stockNuevo: 2380, motivo: 'Retiro físico', usuario: 'Admin', fecha: '2026-10-04T15:00:00Z' }] });
    if (['PATCH', 'PUT'].includes(req.method()) && path.includes('/inventario/2')) {
      const body = req.postDataJSON() as Record<string, unknown>;
      escrituras.push({ method: req.method(), body });
      if (fallo) return route.fulfill({ status: 400, json: { error: 'Stock insuficiente' } });
      if (req.method() === 'PATCH') stock += Number(body.cantidad);
      else { stock = Number(body.stockActual); maximo = body.stockMaximo == null ? null : Number(body.stockMaximo); }
      return route.fulfill({ json: { stockActual: stock, stockMinimo: 100, stockMaximo: maximo } });
    }
    return route.fulfill({ status: 404, json: { error: 'No encontrado' } });
  });
  await page.goto('/admin/inventario');
  await expect(page.getByRole('heading', { name: 'Inventario físico' })).toBeVisible();
  await expect(page.getByRole('article')).toBeVisible();
  return { escrituras, lecturas: () => lecturas };
}

for (const width of [320, 374, 1366]) {
  test(`inventario físico identifica variante y disponibilidad sin overflow en ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await preparar(page);
    const card = page.getByRole('article');
    await expect(card.getByRole('heading', { name: 'Globo Cromado 12 Pulgadas' })).toBeVisible();
    await expect(card.getByText('Color: Dorado')).toBeVisible();
    await expect(card.getByText('SKU: GLO-CRO-DOR-SKU-LARGO-001')).toBeVisible();
    await expect(card.getByText('Stock físico', { exact: true })).toBeVisible();
    await expect(card.getByText('50 unidades físicas por presentación')).toBeVisible();
    await expect(card.getByText('40 presentaciones disponibles', { exact: true })).toBeVisible();
    await expect(card.getByText('2000 presentaciones disponibles', { exact: true })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
    if (width === 320 || width === 1366) await page.screenshot({ path: `/tmp/fase5a-inventario-${width}.png`, fullPage: true });
    await card.getByRole('button', { name: 'Ajustar', exact: true }).click();
    await expect(page.getByLabel('Mínimo físico (unidades)')).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
  });
}

test('agregar 500 y quitar 120 usan cantidades físicas y actualizan disponibilidad', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: '+ Agregar', exact: true }).click();
  await page.getByLabel('Cantidad de unidades físicas').fill('500');
  await page.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[0]).toMatchObject({ method: 'PATCH', body: { cantidad: 500 } });
  await expect(page.getByText('50 presentaciones disponibles', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '− Quitar', exact: true }).click();
  await page.getByLabel('Cantidad de unidades físicas').fill('120');
  await page.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[1]).toMatchObject({ method: 'PATCH', body: { cantidad: -120 } });
  await expect(page.getByText('47 presentaciones disponibles', { exact: true })).toBeVisible();
  expect(r.lecturas()).toBe(3);
});

test('ajuste absoluto permite cero y limpiar máximo sin perder mínimo', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: 'Ajustar', exact: true }).click();
  await page.getByLabel('Nuevo stock físico').fill('0');
  await page.getByLabel('Máximo físico (unidades)').fill('');
  await page.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[0]).toMatchObject({ method: 'PUT', body: { stockActual: 0, stockMinimo: 100, stockMaximo: null } });
  await expect(page.getByRole('button', { name: '− Quitar', exact: true })).toBeDisabled();
});

test('inputs inválidos y retiro superior al stock no llaman la API', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: '− Quitar', exact: true }).click();
  const input = page.getByLabel('Cantidad de unidades físicas');
  for (const valor of ['0', '-1', '1.5', '2147483648', '']) {
    await input.fill(valor);
    await page.getByRole('button', { name: 'Guardar movimiento' }).click();
    expect(r.escrituras).toHaveLength(0);
  }
  await input.fill('2001');
  await page.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('alert')).toHaveText('Stock insuficiente para retirar esa cantidad.');
  expect(r.escrituras).toHaveLength(0);
});

test('error API se muestra sin alterar stock ni cerrar el formulario', async ({ page }) => {
  const r = await preparar(page, true);
  await page.getByRole('button', { name: '+ Agregar', exact: true }).click();
  await page.getByLabel('Cantidad de unidades físicas').fill('500');
  await page.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('alert')).toHaveText('Stock insuficiente');
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(r.lecturas()).toBe(1);
});

test('historial expresa salida en unidades físicas', async ({ page }) => {
  await preparar(page);
  await page.getByRole('button', { name: 'Ver movimientos' }).click();
  await expect(page.getByText('Cantidades expresadas en unidades físicas base.')).toBeVisible();
  await expect(page.getByText('−120', { exact: true })).toBeVisible();
});

test('paginación permite acceder a las variantes fuera de la primera página', async ({ page }) => {
  await preparar(page, false, 3);
  await expect(page.getByRole('navigation', { name: 'Paginación del inventario' })).toContainText('Página 1 de 3');
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Paginación del inventario' })).toContainText('Página 2 de 3');
  await page.getByRole('button', { name: 'Anterior', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Paginación del inventario' })).toContainText('Página 1 de 3');
});
