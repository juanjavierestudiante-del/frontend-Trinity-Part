import { expect, test, type Page } from 'playwright/test';
import {
  interceptarApi,
  manejarSesion,
  pedidoDetalle,
  responder,
} from './support/api';

const producto = (
  idProducto: number,
  nombre: string,
  slug: string,
  precioUnitarioDesde: string,
  precioComercialDesde = precioUnitarioDesde,
) => ({
  idProducto,
  slug,
  nombre,
  descripcionCorta: `Fixture de ${nombre}.`,
  destacado: false,
  rating: 5,
  categoria: { idCategoria: 1, nombre: 'Pruebas', slug: 'pruebas', imagenUrl: null, subcategorias: [] },
  imagenes: [],
  presentaciones: [
    { idPresentacion: 17, nombre: 'Caja x 12', unidadesReferencia: 12, salto: 12, minimo: 12, principal: true, orden: 1 },
  ],
  precioUnitarioDesde,
  precioComercialDesde,
});

const linea = (
  idDetalle: number,
  cantidad: number,
  precioUnitario: string,
  totalLinea: string,
  color: string,
) => ({
  idDetalle,
  cantidad,
  precioUnitario,
  totalLinea,
  stockActual: 48,
  disponible: true,
  stockSuficiente: true,
  motivo: null,
  producto: { idProducto: 1, nombre: 'Producto E2E Pricing', slug: 'producto-e2e-pricing', imagenPrincipal: null },
  variante: { idVariante: idDetalle, sku: `E2E-${idDetalle}`, color: { idValor: idDetalle, valor: color, visualValue: null } },
  presentacion: { idPresentacion: 17, nombre: 'Caja x 12', unidadesReferencia: 12, salto: 12, minimo: 12 },
});

const carrito = {
  idCarrito: 901,
  fechaCreacion: '2026-12-05T10:00:00.000Z',
  items: [
    linea(1, 3, '18.00', '54.00', 'Rojo'),
    linea(2, 2, '25.00', '50.00', 'Turquesa'),
  ],
  total: '104.00',
  lineas: 2,
  unidades: 5,
};

const pedido = {
  ...pedidoDetalle(901),
  total: '104.00',
  items: [
    {
      idDetalle: 1,
      idVariante: 1,
      idPresentacion: 17,
      idListaPrecio: 1,
      cantidad: 3,
      precioUnitario: '18.00',
      totalLinea: '54.00',
      saltoUsado: 12,
      minimoUsado: 12,
      presentacionNombre: 'Caja x 12',
      nombreProductoSnapshot: 'Producto E2E Pricing',
      skuSnapshot: 'E2E-1',
      nombreAtributoPrincipalSnapshot: 'Color',
      valorAtributoPrincipalSnapshot: 'Rojo',
    },
    {
      idDetalle: 2,
      idVariante: 2,
      idPresentacion: 17,
      idListaPrecio: 1,
      cantidad: 2,
      precioUnitario: '25.00',
      totalLinea: '50.00',
      saltoUsado: 12,
      minimoUsado: 12,
      presentacionNombre: 'Caja x 12',
      nombreProductoSnapshot: 'Producto E2E Pricing',
      skuSnapshot: 'E2E-2',
      nombreAtributoPrincipalSnapshot: 'Color',
      valorAtributoPrincipalSnapshot: 'Turquesa',
    },
  ],
};

async function preparar(page: Page, opciones: { onPedido?: (body: Record<string, unknown>) => void } = {}) {
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo)) return true;
    if (ruta.endsWith('/productos') && metodo === 'GET') {
      await responder(route, {
        data: [
          producto(901, 'Producto E2E Pricing', 'producto-e2e-pricing', '0.6667', '8.00'),
          producto(902, 'Producto E2E Uniforme', 'producto-e2e-uniforme', '25.00'),
        ],
        meta: { page: 1, limit: 20, total: 2 },
      });
      return true;
    }
    if (ruta.endsWith('/carrito/count')) {
      await responder(route, { count: 2, unidades: 5 });
      return true;
    }
    if (ruta.endsWith('/carrito') && metodo === 'GET') {
      await responder(route, carrito);
      return true;
    }
    if (ruta.endsWith('/entrega/puntos')) {
      await responder(route, {
        data: [{ idPuntoEntrega: 1, nombre: 'Punto E2E', descripcion: null, referencia: null, tipo: 'PUNTO_ENTREGA', orden: 1 }],
      });
      return true;
    }
    if (ruta.endsWith('/entrega/configuracion')) {
      await responder(route, {
        data: { deliveryHabilitado: false, montoMinimoDelivery: '150.00', mensajeDelivery: null },
      });
      return true;
    }
    if (ruta === '/pedidos' && metodo === 'POST') {
      opciones.onPedido?.(route.request().postDataJSON());
      await responder(route, pedido, 201);
      return true;
    }
    if (ruta === '/pedidos/901' && metodo === 'GET') {
      await responder(route, pedido);
      return true;
    }
    return false;
  });
}

test('las cards muestran el precio comercial mínimo en vez del unitario de referencia', async ({ page }) => {
  await preparar(page);
  await page.goto('/catalogo');
  await expect(page.getByRole('heading', { name: 'Producto E2E Pricing' })).toBeVisible();
  await expect(page.getByText('Desde Bs. 8')).toBeVisible();
  await expect(page.getByText('Desde Bs. 0.6667')).toHaveCount(0);
  await expect(page.getByText('Desde Bs. 25.00')).toBeVisible();
});

test('el carrito muestra precioUnitario y totalLinea del backend sin grupos de precio', async ({ page }) => {
  await preparar(page);
  await page.goto('/carrito');
  await expect(page.getByText('Bs. 18.00 por presentación')).toBeVisible();
  await expect(page.getByText('Bs. 25.00 por presentación')).toBeVisible();
  await expect(page.getByText('Bs. 54.00', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Bs. 50.00', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Bs. 104.00', { exact: true }).first()).toBeVisible();
  await expect(page.getByLabel('Carrito de compras (5 unidades)')).toBeVisible();
  await expect(page.getByText('Precio por cantidad aplicado:')).toHaveCount(0);
});

test('checkout y confirmación conservan los totales y snapshots del backend', async ({ page }) => {
  let body: Record<string, unknown> | undefined;
  await preparar(page, { onPedido: (recibido) => { body = recibido; } });
  await page.goto('/checkout');
  await expect(page.getByText('Rojo')).toBeVisible();
  await expect(page.getByText('Turquesa')).toBeVisible();
  await expect(page.getByText('Bs. 104.00', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await page.waitForURL('**/checkout/confirmacion/901');
  expect(body).toMatchObject({ nombreContacto: 'Ana Pérez', metodoEntrega: 'PUNTO_ENTREGA', idPuntoEntrega: 1 });

  await expect(page.getByText('#901')).toBeVisible();
  await expect(page.getByText('3x Producto E2E Pricing')).toBeVisible();
  await expect(page.getByText('Caja x 12 · Rojo')).toBeVisible();
  await expect(page.getByText('Bs. 54.00', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('2x Producto E2E Pricing')).toBeVisible();
  await expect(page.getByText('Caja x 12 · Turquesa')).toBeVisible();
  await expect(page.getByText('Total: Bs. 104.00')).toBeVisible();
});
