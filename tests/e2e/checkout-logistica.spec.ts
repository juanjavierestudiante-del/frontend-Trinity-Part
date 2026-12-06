import { expect, test, type Page } from 'playwright/test';
import {
  carritoCon,
  interceptarApi,
  lineaCarrito,
  manejarSesion,
  pedidoDetalle,
  responder,
} from './support/api';

const puntos = [
  { idPuntoEntrega: 1, nombre: 'Plaza Bolivia', descripcion: null, referencia: 'Referencia', tipo: 'PUNTO_ENTREGA', orden: 1 },
  { idPuntoEntrega: 2, nombre: 'Recojo en tienda', descripcion: null, referencia: null, tipo: 'RECOJO_TIENDA', orden: 2 },
];

const configuracion = {
  deliveryHabilitado: true,
  montoMinimoDelivery: '150',
  mensajeDelivery: null,
};

interface OpcionesCheckout {
  total?: string;
  configuracion?: typeof configuracion;
  pedidoId?: number;
  onPedido?: (body: Record<string, unknown>) => void;
  respuestaPedido?: { status: number; body: unknown };
}

async function prepararCheckout(
  page: Page,
  {
    total = '120.00',
    configuracion: config = configuracion,
    pedidoId = 42,
    onPedido,
    respuestaPedido,
  }: OpcionesCheckout = {},
) {
  const linea = lineaCarrito({
    cantidad: 12,
    precioUnitario: '10.00',
    totalLinea: total === '120.00' ? '120.00' : total,
  });

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo)) return true;
    if (ruta.endsWith('/carrito/count')) {
      await responder(route, { count: 1, unidades: 12 });
      return true;
    }
    if (ruta.endsWith('/carrito') && metodo === 'GET') {
      await responder(route, carritoCon(linea, total));
      return true;
    }
    if (ruta.endsWith('/entrega/puntos')) {
      await responder(route, { data: puntos });
      return true;
    }
    if (ruta.endsWith('/entrega/configuracion')) {
      await responder(route, { data: config });
      return true;
    }
    if (ruta === '/pedidos' && metodo === 'POST') {
      const body = route.request().postDataJSON();
      onPedido?.(body);
      if (respuestaPedido) {
        await responder(route, respuestaPedido.body, respuestaPedido.status);
        return true;
      }
      await responder(route, pedidoDetalle(pedidoId), 201);
      return true;
    }
    if (ruta === `/pedidos/${pedidoId}` && metodo === 'GET') {
      await responder(route, pedidoDetalle(pedidoId));
      return true;
    }
    return false;
  });

  await page.goto('/checkout');
  await page.locator('input[name="metodoEntrega"][value="PUNTO_ENTREGA"]').waitFor();
}

test('precarga contacto y envía un body limpio para punto de entrega', async ({ page }) => {
  let body: Record<string, unknown> | undefined;
  await prepararCheckout(page, { onPedido: (recibido) => { body = recibido; } });

  await expect(page.getByLabel('Nombre de contacto')).toHaveValue('Ana Pérez');
  await expect(page.getByLabel('Celular (WhatsApp)')).toHaveValue('+59171234567');
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await page.waitForURL('**/checkout/confirmacion/42');
  await expect(page.getByRole('heading', { name: '¡Pedido recibido!' })).toBeVisible();
  await expect(page.getByText('#42')).toBeVisible();

  expect(body).toEqual({ nombreContacto: 'Ana Pérez', telefonoContacto: '+59171234567', notas: null, metodoEntrega: 'PUNTO_ENTREGA', idPuntoEntrega: 1 });
});

test('envía RECOJO_TIENDA sin dirección legacy ni campos de delivery', async ({ page }) => {
  let body: Record<string, unknown> | undefined;
  await prepararCheckout(page, { pedidoId: 43, onPedido: (recibido) => { body = recibido; } });

  await page.locator('input[name="metodoEntrega"][value="RECOJO_TIENDA"]').check({ force: true });
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await page.waitForURL('**/checkout/confirmacion/43');

  expect(body).toEqual({ nombreContacto: 'Ana Pérez', telefonoContacto: '+59171234567', notas: null, metodoEntrega: 'RECOJO_TIENDA', idPuntoEntrega: 2 });
});

test('explica delivery deshabilitado o bajo el mínimo', async ({ page }) => {
  await prepararCheckout(page, { total: '120.00' });
  await expect(page.getByText('Disponible desde Bs. 150.00. Te faltan Bs. 30.00.')).toBeVisible();
  await expect(page.locator('input[name="metodoEntrega"][value="DELIVERY"]')).toBeDisabled();

  await prepararCheckout(page, {
    total: '120.00',
    configuracion: { deliveryHabilitado: false, montoMinimoDelivery: '150', mensajeDelivery: 'Delivery pausado hoy' },
  });
  await expect(page.getByText('Delivery pausado hoy')).toBeVisible();
  await expect(page.locator('input[name="metodoEntrega"][value="DELIVERY"]')).toBeDisabled();
});

test('valida delivery y envía solamente los campos del método', async ({ page }) => {
  let body: Record<string, unknown> | undefined;
  await prepararCheckout(page, {
    total: '200.00',
    pedidoId: 44,
    onPedido: (recibido) => { body = recibido; },
  });
  await page.locator('input[name="metodoEntrega"][value="DELIVERY"]').check({ force: true });
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByText('La zona es obligatoria')).toBeVisible();
  await expect(page.getByText('La dirección es obligatoria')).toBeVisible();
  await page.getByLabel('Zona').fill('Sopocachi');
  await page.getByLabel('Dirección').fill('Av. 6 de Agosto 100');
  await page.getByLabel('Referencia (opcional)').fill('Puerta azul');
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await page.waitForURL('**/checkout/confirmacion/44');

  expect(body).toEqual({ nombreContacto: 'Ana Pérez', telefonoContacto: '+59171234567', notas: null, metodoEntrega: 'DELIVERY', deliveryZona: 'Sopocachi', deliveryDireccion: 'Av. 6 de Agosto 100', deliveryReferencia: 'Puerta azul' });
  expect(body).not.toHaveProperty('idPuntoEntrega');
  expect(body).not.toHaveProperty('total');
  expect(body).not.toHaveProperty('puntoEntregaNombre');
});

test('un 409 de stock muestra el motivo del backend y pide revisar el carrito', async ({ page }) => {
  await prepararCheckout(page, {
    total: '200.00',
    respuestaPedido: {
      status: 409,
      body: { statusCode: 409, message: 'Stock insuficiente: disponible 0, solicitado 12.' },
    },
  });
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(
    page.getByText('Stock insuficiente: disponible 0, solicitado 12. Revisa tu carrito antes de reintentar.'),
  ).toBeVisible();
  await expect(page).not.toHaveURL(/checkout\/confirmacion/);
});

test('mantiene el checkout logístico usable sin desborde en los viewports objetivo', async ({ page }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1366, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    await prepararCheckout(page);

    await expect(page.getByLabel('Nombre de contacto')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirmar pedido' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
