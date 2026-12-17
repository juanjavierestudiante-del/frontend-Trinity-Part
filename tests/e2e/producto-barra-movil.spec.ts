import { expect, test, type Page } from 'playwright/test';
import type { ProductoPublicoDetalle } from '../../src/types/catalogo.types';
import { interceptarApi, responder } from './support/api';

const crearProducto = (variantes: ProductoPublicoDetalle['variantes']): ProductoPublicoDetalle => ({
  idProducto: 2,
  slug: 'producto-barra-movil',
  nombre: 'Producto barra móvil',
  descripcionCorta: 'Fixture de barra móvil.',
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
      idPresentacion: 21,
      nombre: 'Unidad',
      unidadesReferencia: 1,
      salto: 1,
      minimo: 1,
      principal: true,
      orden: 1,
    },
  ],
  precioUnitarioDesde: '45.00',
  descripcion: 'Fixture de barra móvil con varios colores para comprobar el scroll.',
  variantes,
  listasPrecio: [
    {
      idListaPrecio: 1,
      nombre: 'Principal',
      orden: 1,
      esPrincipal: true,
      precios: [
        { idPresentacion: 21, precioUnitario: '45.00', precioReferencia: '45.00', disponible: true },
      ],
    },
  ],
});

const variante = (
  idVariante: number,
  valor: string,
  stockActual: number,
  visualValue: string | null = null
) => ({
  idVariante,
  sku: `SKU-${idVariante}`,
  idListaPrecio: 1,
  valor: { id: idVariante, valor, visualValue },
  stockActual,
  imagenes: [],
});

async function preparar(page: Page, producto: ProductoPublicoDetalle) {
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (ruta.endsWith('/carrito/count')) {
      await responder(route, { count: 0, unidades: 0 });
      return true;
    }
    if (ruta.endsWith(`/productos/${producto.slug}`) && metodo === 'GET') {
      await responder(route, { data: producto });
      return true;
    }
    return false;
  });
}

const barra = (page: Page) => page.getByRole('complementary', { name: 'Compra rápida' });

test.describe('barra de compra móvil', () => {
  test('aparece cuando el botón del flujo no se ve y se oculta al verlo', async ({ page }) => {
    const producto = crearProducto([variante(1, 'Azul', 80), variante(2, 'Rojo', 40)]);
    await preparar(page, producto);
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(`/productos/${producto.slug}`);
    await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();

    await expect(barra(page)).toBeVisible();
    const boton = barra(page).getByRole('button');
    const caja = await boton.boundingBox();
    expect(caja?.height ?? 0).toBeGreaterThanOrEqual(44);

    const enFlujo = page.locator('aside:not([aria-label])').getByRole('button', { name: 'Agregar al carrito' });
    await enFlujo.scrollIntoViewIfNeeded();
    await expect(enFlujo).toBeInViewport();
    await expect(barra(page)).toHaveCount(0);
  });

  test('en móvil los colores son puntos de 28px en un área de 44px con nombre accesible y sin texto visible', async ({ page }) => {
    const producto = crearProducto([
      variante(1, 'Azul', 80, '#0057FF'),
      variante(2, 'Blanco', 0, '#FFFFFF'),
      variante(3, 'Rosa Gold', 0),
    ]);
    await preparar(page, producto);
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(`/productos/${producto.slug}`);
    await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();

    const colores = page.locator('aside:not([aria-label])').getByRole('radiogroup', { name: 'Color' });
    const azul = colores.getByRole('radio', { name: 'Azul' });
    await expect(azul).toHaveAttribute('aria-checked', 'true');
    await expect(colores.getByRole('radio', { name: 'Blanco (Agotado)' })).toBeVisible();
    await expect(colores.getByRole('radio', { name: 'Rosa Gold (Agotado)' })).toBeVisible();
    expect(await azul.evaluate((el) => el.textContent?.trim() ?? '')).toBe('');
    const area = await azul.boundingBox();
    expect(area?.width).toBe(44);
    expect(area?.height).toBe(44);
    await expect(azul.locator('span').first()).toHaveCSS('background-color', 'rgb(0, 87, 255)');
    const punto = await azul.locator('span').first().boundingBox();
    expect(punto?.width).toBe(28);
  });

  test('no se muestra en escritorio', async ({ page }) => {
    const producto = crearProducto([variante(1, 'Azul', 80)]);
    await preparar(page, producto);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/productos/${producto.slug}`);
    await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();
    await expect(barra(page)).toHaveCount(0);
  });

  test('sin color elegido, tocar la barra lleva a las opciones', async ({ page }) => {
    const producto = crearProducto([]);
    await preparar(page, producto);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/productos/${producto.slug}`);
    await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();

    const boton = barra(page).getByRole('button', { name: 'Elige un color' });
    await expect(boton).toBeVisible();
    await expect(boton).toBeEnabled();
    await boton.click();

    await expect(
      page.locator('aside:not([aria-label])').getByRole('radiogroup', { name: 'Presentación' })
    ).toBeInViewport();
  });
});
