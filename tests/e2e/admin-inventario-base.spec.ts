import { expect, test, type Page } from 'playwright/test';
import { interceptarApi, manejarSesion, responder } from './support/api';

const admin = { id_usuario: 1, nombre: 'Admin', apellido: null, email: 'admin@example.test', telefono: null, avatarUrl: null, rol: 'ADMIN', estado: 'Activo', emailVerificado: true, telefonoVerificado: false };

async function preparar(page: Page, fallo = false, paginas = 1, conPresentaciones = true) {
  let stock = 2000;
  let maximo: number | null = 3000;
  const escrituras: Array<{ method: string; body: Record<string, unknown> }> = [];
  let lecturas = 0;
  const fila = () => ({ idProducto: 1, producto: 'Globo Cromado 12 Pulgadas', productoInfo: { idProducto: 1, nombre: 'Globo Cromado 12 Pulgadas' }, idVariante: 2,
    sku: 'GLO-CRO-DOR-SKU-LARGO-001', marca: 'Trinity', unidad: 'LEGACY', estado: 'Activo', tieneRegistro: true,
    atributoPrincipal: { nombre: 'Color', valor: 'Dorado' }, stockActual: stock, stockMinimo: 100, stockMaximo: maximo,
    inventario: { stockActual: stock, stockMinimo: 100, stockMaximo: maximo },
    presentaciones: conPresentaciones
      ? [{ idPresentacion: 1, nombre: 'Pack x50', cantidadBase: 50, principal: true, disponible: Math.floor(stock / 50) },
        { idPresentacion: 2, nombre: 'Unidad', cantidadBase: 1, principal: false, disponible: stock }]
      : [] });

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;

    if (ruta.endsWith('/admin/inventario') && metodo === 'GET') {
      lecturas += 1;
      const url = new URL(route.request().url());
      await responder(route, { items: [fila()], total: paginas === 1 ? 1 : paginas * 20, page: Number(url.searchParams.get('page') ?? 1), limit: 20, totalPages: paginas });
      return true;
    }

    if (ruta.endsWith('/admin/inventario/alertas') && metodo === 'GET') {
      await responder(route, []);
      return true;
    }

    if (ruta.endsWith('/historial') && metodo === 'GET') {
      await responder(route, [{ idMovimiento: 1, tipo: 'Salida', cantidad: 120, stockAnterior: 2500, stockNuevo: 2380, motivo: 'Retiro físico', usuario: 'Admin', fecha: '2026-10-04T15:00:00Z' }]);
      return true;
    }

    if (['PATCH', 'PUT'].includes(metodo) && ruta.includes('/admin/inventario/2')) {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      escrituras.push({ method: metodo, body });
      if (fallo) {
        await responder(route, { statusCode: 400, error: 'Stock insuficiente' }, 400);
        return true;
      }
      if (metodo === 'PATCH') stock += Number(body.cantidad);
      else { stock = Number(body.stockActual); maximo = body.stockMaximo == null ? null : Number(body.stockMaximo); }
      await responder(route, { stockActual: stock, stockMinimo: 100, stockMaximo: maximo });
      return true;
    }

    return false;
  });

  await page.goto('/admin/inventario');
  await expect(page).toHaveURL(/\/admin\/inventario$/);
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
    await expect(card.getByText('2000 unidades · 40 packs disponibles', { exact: true })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
    if (width === 320 || width === 1366) await page.screenshot({ path: `/tmp/fase5a-inventario-${width}.png`, fullPage: true });
    await card.getByRole('button', { name: 'Ajustar', exact: true }).click();
    await expect(page.getByLabel('Cantidad en:')).toBeVisible();
    await expect(page.getByLabel('Mínimo físico (Pack x50)')).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
  });
}

test('agregar 500 y quitar 120 usan cantidades físicas y actualizan disponibilidad', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: '+ Agregar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad en:').selectOption({ label: 'Unidades físicas' });
  await dialog.getByLabel('Cantidad (unidades)').fill('500');
  await expect(dialog.getByRole('status')).toHaveText('500 unidades = 10 packs + 0 sueltas');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[0]).toMatchObject({ method: 'PATCH', body: { cantidad: 500 } });
  await expect(page.getByText('50 presentaciones disponibles', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '− Quitar', exact: true }).click();
  await dialog.getByLabel('Cantidad en:').selectOption({ label: 'Unidades físicas' });
  await dialog.getByLabel('Cantidad (unidades)').fill('120');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[1]).toMatchObject({ method: 'PATCH', body: { cantidad: -120 } });
  await expect(page.getByText('47 presentaciones disponibles', { exact: true })).toBeVisible();
  expect(r.lecturas()).toBe(3);
});

test('ajuste absoluto permite cero y limpiar máximo sin perder mínimo', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: 'Ajustar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nuevo stock físico (Pack x50)').fill('0');
  await dialog.getByLabel('Máximo físico (Pack x50)').fill('');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[0]).toMatchObject({ method: 'PUT', body: { stockActual: 0, stockMinimo: 100, stockMaximo: null } });
  await expect(page.getByRole('button', { name: '− Quitar', exact: true })).toBeDisabled();
});

test('inputs inválidos y retiro superior al stock no llaman la API', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: '− Quitar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad en:').selectOption({ label: 'Unidades físicas' });
  const input = dialog.getByLabel('Cantidad (unidades)');
  for (const valor of ['0', '-1', '1.5', '2147483648', '']) {
    await input.fill(valor);
    await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    expect(r.escrituras).toHaveLength(0);
  }
  await input.fill('2001');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Stock insuficiente para retirar esa cantidad.');
  expect(r.escrituras).toHaveLength(0);
});

test('error API se muestra sin alterar stock ni cerrar el formulario', async ({ page }) => {
  const r = await preparar(page, true);
  await page.getByRole('button', { name: '+ Agregar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad en:').selectOption({ label: 'Unidades físicas' });
  await dialog.getByLabel('Cantidad (unidades)').fill('500');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Stock insuficiente');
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

test('convertir 20 Pack x50 a 1000 unidades físicas antes de guardar', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: '+ Agregar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad en:').selectOption({ label: 'Pack x50' });
  await dialog.getByLabel('Cantidad (Pack x50)').fill('20');
  await expect(dialog.getByRole('status')).toHaveText('20 × 50 = 1000 unidades físicas');
  await expect(dialog.getByText('Stock actual: 40 packs (2000 unidades)', { exact: true })).toBeVisible();
  await expect(dialog.getByText('→ Nuevo: 60 packs (3000 unidades)', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[0]).toMatchObject({ method: 'PATCH', body: { cantidad: 1000 } });
});

test('bloquea por encima de INT4 tras convertir packs y permite justo el límite', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: '+ Agregar', exact: true }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad (Pack x50)').fill('42949672');
  await expect(dialog.getByRole('status')).toHaveText('42949672 × 50 = 2147483600 unidades físicas');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[0]).toMatchObject({ method: 'PATCH', body: { cantidad: 2147483600 } });

  await page.getByRole('button', { name: '− Quitar', exact: true }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad (Pack x50)').fill('42949673');
  await expect(dialog.getByRole('status')).toHaveText('42949673 × 50 = 2147483650 unidades físicas');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('La cantidad convertida supera el máximo permitido (2.147.483.647 unidades).');
  expect(r.escrituras).toHaveLength(1);
});

test('el cero queda bloqueado en agregar y quitar y permitido en ajustar', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: '+ Agregar', exact: true }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad (Pack x50)').fill('0');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Ingresa una cantidad entera válida de unidades físicas.');
  expect(r.escrituras).toHaveLength(0);
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('button', { name: '− Quitar', exact: true }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad (Pack x50)').fill('0');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Ingresa una cantidad entera válida de unidades físicas.');
  expect(r.escrituras).toHaveLength(0);
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('button', { name: 'Ajustar', exact: true }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nuevo stock físico (Pack x50)').fill('0');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[0]).toMatchObject({ method: 'PUT', body: { stockActual: 0, stockMinimo: 100, stockMaximo: 3000 } });
});

test('sin presentaciones el formulario trabaja directo en unidades físicas', async ({ page }) => {
  const r = await preparar(page, false, 1, false);
  const card = page.getByRole('article');
  await expect(card.getByText('2000 unidades disponibles', { exact: true })).toBeVisible();
  await card.getByRole('button', { name: '+ Agregar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Cantidad en:')).toHaveCount(0);
  await expect(dialog.getByRole('combobox')).toHaveCount(0);
  await expect(dialog.getByLabel('Cantidad de unidades físicas')).toBeVisible();
  await dialog.getByLabel('Cantidad de unidades físicas').fill('500');
  await expect(dialog.getByRole('status')).toHaveText('500 unidades físicas');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[0]).toMatchObject({ method: 'PATCH', body: { cantidad: 500 } });
});

test('quitar 41 packs excede el stock y no llama a la API', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: '− Quitar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad (Pack x50)').fill('41');
  await expect(dialog.getByRole('status')).toHaveText('41 × 50 = 2050 unidades físicas');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Stock insuficiente para retirar esa cantidad.');
  expect(r.escrituras).toHaveLength(0);
});

test('cambiar de Pack x50 a unidades físicas conserva el valor convertido', async ({ page }) => {
  await preparar(page);
  await page.getByRole('button', { name: '+ Agregar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad (Pack x50)').fill('20');
  await expect(dialog.getByRole('status')).toHaveText('20 × 50 = 1000 unidades físicas');
  await dialog.getByLabel('Cantidad en:').selectOption({ label: 'Unidades físicas' });
  await expect(dialog.getByLabel('Cantidad (unidades)')).toHaveValue('1000');
  await expect(dialog.getByRole('status')).toHaveText('1000 unidades = 20 packs + 0 sueltas');
});

test('preserva las unidades sueltas al alternar packs y unidades físicas', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: '+ Agregar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Cantidad en:').selectOption({ label: 'Unidades físicas' });
  await dialog.getByLabel('Cantidad (unidades)').fill('1030');
  await expect(dialog.getByRole('status')).toHaveText('1030 unidades = 20 packs + 30 sueltas');
  await expect(dialog.getByText('Stock actual: 2000 unidades (40 packs + 0 sueltas)', { exact: true })).toBeVisible();
  await dialog.getByLabel('Cantidad en:').selectOption({ label: 'Pack x50' });
  await expect(dialog.getByLabel('Cantidad (Pack x50)')).toHaveValue('20');
  await expect(dialog.getByRole('status')).toHaveText('20 packs + 30 sueltas = 1030 unidades físicas');
  await dialog.getByLabel('Cantidad en:').selectOption({ label: 'Unidades físicas' });
  await expect(dialog.getByLabel('Cantidad (unidades)')).toHaveValue('1030');
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[0]).toMatchObject({ method: 'PATCH', body: { cantidad: 1030 } });
});

test('mínimo y máximo en packs se envían convertidos a unidades físicas', async ({ page }) => {
  const r = await preparar(page);
  await page.getByRole('button', { name: 'Ajustar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Nuevo stock físico (Pack x50)')).toHaveValue('40');
  await dialog.getByLabel('Nuevo stock físico (Pack x50)').fill('60');
  await dialog.getByLabel('Mínimo físico (Pack x50)').fill('20');
  await dialog.getByLabel('Máximo físico (Pack x50)').fill('50');
  await expect(dialog.getByText('Stock actual: 40 packs (2000 unidades)', { exact: true })).toBeVisible();
  await expect(dialog.getByText('→ Nuevo: 60 packs (3000 unidades)', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(r.escrituras[0]).toMatchObject({ method: 'PUT', body: { stockActual: 3000, stockMinimo: 1000, stockMaximo: 2500 } });
});
