import { expect, test, type Page } from 'playwright/test';
import { interceptarApi, manejarSesion, pedidoDetalle, responder } from './support/api';

const pedido = {
  ...pedidoDetalle(77),
  total: '120.00',
  items: [
    {
      ...pedidoDetalle(77).items[0],
      nombreProductoSnapshot: 'Producto de confirmación',
      presentacionNombre: 'Caja x 12',
      valorAtributoPrincipalSnapshot: 'Azul',
      cantidad: 12,
      totalLinea: '120.00',
    },
  ],
};

async function preparar(page: Page, respuesta: { status: number; body: unknown }) {
  let lecturas = 0;
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo)) return true;
    if (ruta === '/pedidos/77' && metodo === 'GET') {
      lecturas += 1;
      await responder(route, respuesta.body, respuesta.status);
      return true;
    }
    return false;
  });
  return { lecturas: () => lecturas };
}

test('carga la confirmación por id con snapshots y WhatsApp sin recalcular', async ({ page }) => {
  await preparar(page, { status: 200, body: pedido });
  await page.goto('/checkout/confirmacion/77');

  await expect(page.getByRole('heading', { name: '¡Pedido recibido!' })).toBeVisible();
  await expect(page.getByText('#77')).toBeVisible();
  await expect(page.getByText('Pendiente')).toBeVisible();
  await expect(page.getByText('12x Producto de confirmación')).toBeVisible();
  await expect(page.getByText('Caja x 12 · Azul')).toBeVisible();
  await expect(page.getByText('Bs. 120.00', { exact: true }).first()).toBeVisible();

  const href = await page.getByRole('link', { name: 'Confirmar pedido por WhatsApp' }).getAttribute('href');
  const mensaje = decodeURIComponent(href ?? '');
  expect(mensaje).toContain('12x Producto de confirmación · Caja x 12 · Azul — Bs. 120.00');
  expect(mensaje).toContain('Total: Bs. 120.00');
});

test('la confirmación sobrevive a una recarga', async ({ page }) => {
  const { lecturas } = await preparar(page, { status: 200, body: pedido });
  await page.goto('/checkout/confirmacion/77');
  await expect(page.getByText('#77')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: '¡Pedido recibido!' })).toBeVisible();
  await expect(page.getByText('12x Producto de confirmación')).toBeVisible();
  await expect(page.getByText('Bs. 120.00', { exact: true }).first()).toBeVisible();
  expect(lecturas()).toBeGreaterThan(1);
});

test('un 404 muestra el estado controlado con enlace al perfil', async ({ page }) => {
  await preparar(page, {
    status: 404,
    body: { statusCode: 404, message: 'Pedido no encontrado.' },
  });
  await page.goto('/checkout/confirmacion/77');

  await expect(page.getByRole('heading', { name: 'Pedido no encontrado' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ir a mi perfil' })).toHaveAttribute('href', '/perfil');
});

test('un 403 muestra el estado de acceso denegado', async ({ page }) => {
  await preparar(page, {
    status: 403,
    body: { statusCode: 403, message: 'No autorizado' },
  });
  await page.goto('/checkout/confirmacion/77');

  await expect(page.getByRole('heading', { name: 'No tienes acceso a este pedido' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ir a mi perfil' })).toHaveAttribute('href', '/perfil');
});
