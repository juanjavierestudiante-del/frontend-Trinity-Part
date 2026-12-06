import { expect, test, type Page } from 'playwright/test';
import type { ProductoPublicoDetalle } from '../../src/types/catalogo.types';
import {
  interceptarApi,
  lineaCarrito,
  manejarSesion,
  responder,
} from './support/api';

const producto: ProductoPublicoDetalle = {
  idProducto: 1,
  slug: 'producto-optimista',
  nombre: 'Producto optimista',
  descripcionCorta: 'Fixture de compra optimista.',
  destacado: false,
  rating: null,
  categoria: {
    idCategoria: 1,
    nombre: 'Pruebas',
    slug: 'pruebas',
    imagenUrl: null,
    subcategorias: [],
  },
  imagenes: [],
  presentaciones: [
    {
      idPresentacion: 17,
      nombre: 'Caja x 12',
      unidadesReferencia: 12,
      salto: 12,
      minimo: 12,
      principal: true,
      orden: 1,
    },
  ],
  precioUnitarioDesde: '10.00',
  descripcion: 'Fixture de compra optimista.',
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
        {
          idPresentacion: 17,
          precioUnitario: '10.00',
          precioReferencia: '10.00',
          disponible: true,
        },
      ],
    },
  ],
};

const linea = lineaCarrito({
  cantidad: 12,
  precioUnitario: '10.00',
  totalLinea: '120.00',
  stockActual: 100,
});

const carritoConLinea = (cantidad: number, total: string) => ({
  idCarrito: 1,
  fechaCreacion: '2026-12-05T10:00:00.000Z',
  items: [{ ...linea, cantidad, totalLinea: total }],
  total,
  lineas: 1,
  unidades: cantidad,
});

const demora = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Escenario {
  postCompletado: () => boolean;
  patchCompletado: () => boolean;
  lecturasCarrito: () => number;
}

async function preparar(page: Page, opciones: { fallarPost?: boolean } = {}): Promise<Escenario> {
  let postCompletado = false;
  let patchCompletado = false;
  let lecturasCarrito = 0;

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo)) return true;

    if (ruta.endsWith('/carrito/count')) {
      await responder(route, { count: 0, unidades: 0 });
      return true;
    }

    if (ruta.endsWith('/carrito') && metodo === 'GET') {
      lecturasCarrito += 1;
      await responder(route, carritoConLinea(12, '120.00'));
      return true;
    }

    if (ruta.endsWith('/carrito/items') && metodo === 'POST') {
      await demora(1200);
      postCompletado = true;
      if (opciones.fallarPost) {
        await responder(route, { message: 'Sin stock para agregar.' }, 500);
        return true;
      }
      await responder(route, carritoConLinea(12, '120.00'), 201);
      return true;
    }

    if (ruta.endsWith('/carrito/items/1') && metodo === 'PATCH') {
      await demora(1200);
      patchCompletado = true;
      await responder(route, carritoConLinea(24, '240.00'));
      return true;
    }

    if (ruta.endsWith(`/productos/${producto.slug}`) && metodo === 'GET') {
      await responder(route, { data: producto });
      return true;
    }

    if (ruta.endsWith('/entrega/puntos')) {
      await responder(route, {
        data: [
          {
            idPuntoEntrega: 1,
            nombre: 'Punto de prueba',
            descripcion: null,
            referencia: null,
            tipo: 'PUNTO_ENTREGA',
            orden: 1,
          },
        ],
      });
      return true;
    }

    if (ruta.endsWith('/entrega/configuracion')) {
      await responder(route, {
        data: { deliveryHabilitado: false, montoMinimoDelivery: '150.00', mensajeDelivery: null },
      });
      return true;
    }

    return false;
  });

  return {
    postCompletado: () => postCompletado,
    patchCompletado: () => patchCompletado,
    lecturasCarrito: () => lecturasCarrito,
  };
}

test('el contador del carrito se actualiza antes de que responda el servidor', async ({ page }) => {
  const escenario = await preparar(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/productos/${producto.slug}`);
  await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();

  const agregar = page.getByRole('button', { name: 'Agregar al carrito' });
  test.skip((await agregar.count()) === 0, 'VITE_FEATURE_COMPRA_PUBLICA desactivado');

  await agregar.click();
  await expect(page.getByText(/Caja x 12 agregada al carrito\./)).toBeVisible({ timeout: 600 });
  const agregado = page.getByRole('button', { name: 'Agregado al carrito' });
  await expect(agregado).toBeVisible({ timeout: 600 });
  await expect(agregado).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.getByLabel('Carrito de compras (12 unidades)')).toBeVisible({ timeout: 600 });
  expect(escenario.postCompletado()).toBe(false);

  await expect.poll(() => escenario.postCompletado()).toBe(true);
  await expect(page.getByRole('button', { name: 'Ver carrito' })).toBeVisible();
  await expect(page.getByLabel('Carrito de compras (12 unidades)')).toBeVisible();
});

test('el aviso de agregado se ve en móvil sin esperar al servidor', async ({ page }) => {
  const escenario = await preparar(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/productos/${producto.slug}`);
  await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();

  const agregar = page.getByRole('button', { name: 'Agregar al carrito' }).last();
  test.skip((await agregar.count()) === 0, 'VITE_FEATURE_COMPRA_PUBLICA desactivado');

  await agregar.click();
  const aviso = page.getByRole('status').filter({ hasText: /Caja x 12 agregada al carrito\./ });
  await expect(aviso).toBeVisible({ timeout: 600 });
  await expect(page.getByRole('button', { name: 'Agregado al carrito' }).last()).toBeVisible({
    timeout: 600,
  });

  const caja = await aviso.boundingBox();
  expect(caja).not.toBeNull();
  if (caja) {
    expect(caja.y).toBeGreaterThan(0);
    expect(caja.y + caja.height).toBeLessThanOrEqual(844);
  }
  expect(escenario.postCompletado()).toBe(false);
});

test('revierte el contador y ofrece reintentar si falla el servidor', async ({ page }) => {
  await preparar(page, { fallarPost: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/productos/${producto.slug}`);
  await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();

  const agregar = page.getByRole('button', { name: 'Agregar al carrito' });
  test.skip((await agregar.count()) === 0, 'VITE_FEATURE_COMPRA_PUBLICA desactivado');

  await agregar.click();
  await expect(page.getByRole('button', { name: 'Agregado al carrito' })).toBeVisible({
    timeout: 600,
  });
  await expect(page.getByLabel('Carrito de compras (12 unidades)')).toBeVisible({ timeout: 600 });

  await expect(page.getByText('Sin stock para agregar.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByRole('button', { name: 'No se agregó' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
  await expect(page.getByLabel('Carrito de compras (0 unidades)')).toBeVisible();
});

test('la cantidad del carrito se actualiza antes de que responda el servidor', async ({ page }) => {
  const escenario = await preparar(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/carrito');

  await expect(page.getByText('Bs. 120.00', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Aumentar cantidad de Producto de prueba' }).click();

  await expect(page.getByLabel('Carrito de compras (24 unidades)')).toBeVisible({ timeout: 600 });
  await expect(page.getByRole('status', { name: 'Cantidad de Producto de prueba' })).toHaveText('24');
  expect(escenario.patchCompletado()).toBe(false);

  await expect.poll(() => escenario.patchCompletado()).toBe(true);
  await expect(page.getByLabel('Carrito de compras (24 unidades)')).toBeVisible();
});

test('comprar ahora agrega y abre el checkout sin volver a pedir el carrito', async ({ page }) => {
  const escenario = await preparar(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/productos/${producto.slug}`);
  await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();

  const comprarAhora = page.getByRole('button', { name: 'Comprar ahora' });
  test.skip((await comprarAhora.count()) === 0, 'VITE_FEATURE_COMPRA_PUBLICA desactivado');

  await comprarAhora.click();

  await page.waitForURL('**/checkout');
  await expect(page.getByRole('heading', { name: 'CHECKOUT' })).toBeVisible();
  await expect(page.getByText('Producto de prueba')).toBeVisible();
  await expect(page.getByLabel('Carrito de compras (12 unidades)')).toBeVisible();
  expect(escenario.lecturasCarrito()).toBe(0);
});
