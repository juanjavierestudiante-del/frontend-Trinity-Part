import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from 'playwright/test';
import type { ProductoPublicoDetalle } from '../../src/types/catalogo.types';
import {
  interceptarApi,
  responder,
  usuarioCliente,
  type UsuarioSesionE2E,
} from './support/api';

const CARPETA_IMAGENES = join(process.cwd(), 'test-results', 'compartir-producto');
const ORIGEN_APP = 'http://127.0.0.1:5175';

const productoPiloto: ProductoPublicoDetalle = {
  idProducto: 8,
  slug: 'alambre-led-3-metros',
  nombre: 'Alambre LED 3 Metros',
  descripcionCorta: 'Alambre LED flexible de 3 metros.',
  descripcion: 'Alambre LED flexible de 3 metros para decoración.',
  destacado: false,
  rating: null,
  categoria: { idCategoria: 5, nombre: 'Luces LED', slug: 'luces-led' },
  imagenes: [
    {
      idImagen: 7,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1790130009/productos/nggw0g8yopkvoamdtbmq.png',
      principal: true,
      orden: 1,
    },
    {
      idImagen: 8,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1790130196/productos/ruwecxm9wtarzqqrdz3p.png',
      principal: false,
      orden: 2,
    },
    {
      idImagen: 9,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1790130260/productos/ulioenhcohh2ps5auolq.png',
      principal: false,
      orden: 3,
    },
    {
      idImagen: 10,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1797456144/productos/dqevxg36g4jlsqnvasbt.jpg',
      principal: false,
      orden: 4,
    },
  ],
  presentaciones: [
    {
      idPresentacion: 9,
      nombre: 'Unidad',
      unidadesReferencia: 1,
      salto: 1,
      minimo: 1,
      principal: true,
      orden: 1,
    },
  ],
  precioUnitarioDesde: '5.0000',
  variantes: [
    {
      idVariante: 56,
      sku: 'P00008-001',
      idListaPrecio: 7,
      valor: { idValor: 23, valor: 'Amarillo Cálido', visualValue: '#F0CD4C' },
      stockActual: 100,
      imagenes: [
        {
          idImagen: 17,
          url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1790300683/variantes/u9fydghllpbjkm1irqaa.png',
          principal: true,
          orden: 1,
        },
        {
          idImagen: 18,
          url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1790300736/variantes/eox2j4e9yebaudp70fxa.png',
          principal: false,
          orden: 2,
        },
      ],
    },
    {
      idVariante: 57,
      sku: 'P00008-002',
      idListaPrecio: 7,
      valor: { idValor: 24, valor: 'Blanco Frío', visualValue: '#FFFFFF' },
      stockActual: 0,
      imagenes: [
        {
          idImagen: 19,
          url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1790300783/variantes/jptrxdyguhk2u377hxbg.png',
          principal: true,
          orden: 1,
        },
        {
          idImagen: 20,
          url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1790300833/variantes/xuqn1or7rb0a4tll9fvs.png',
          principal: false,
          orden: 2,
        },
      ],
    },
  ],
  listasPrecio: [
    {
      idListaPrecio: 7,
      nombre: 'Principal',
      orden: 1,
      esPrincipal: true,
      precios: [
        {
          idPresentacion: 9,
          precioUnitario: '5.0000',
          precioReferencia: '5.0000',
          disponible: true,
        },
      ],
    },
  ],
};

const productoCortina: ProductoPublicoDetalle = {
  ...productoPiloto,
  idProducto: 6,
  slug: 'cortina-metalica-2m-x-1m',
  nombre: 'Cortina Metálica 2m x 1m',
  imagenes: [],
  variantes: [],
};

const otroProducto: ProductoPublicoDetalle = {
  ...productoPiloto,
  idProducto: 5,
  slug: 'otro-producto',
  nombre: 'Otro producto',
  imagenes: [],
  variantes: [],
};

const usuarioConRol = (rol: string): UsuarioSesionE2E => ({
  ...usuarioCliente,
  id_usuario: 910,
  nombre: 'Admin',
  apellido: 'Trinity',
  email: 'admin@example.test',
  rol,
});

async function prepararPagina(
  page: Page,
  rol: string | null,
  producto: ProductoPublicoDetalle = productoPiloto,
): Promise<void> {
  const usuario = rol ? usuarioConRol(rol) : null;
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (ruta.endsWith('/auth/refresh') && metodo === 'POST') {
      if (usuario) {
        await responder(route, { usuario, accessToken: 'e2e-access-token' });
      } else {
        await responder(route, { message: 'Sin sesión' }, 401);
      }
      return true;
    }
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

async function abrirProducto(
  page: Page,
  rol: string | null,
  producto: ProductoPublicoDetalle = productoPiloto,
): Promise<void> {
  await prepararPagina(page, rol, producto);
  await page.goto(`/productos/${producto.slug}`);
  await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();
}

const botonCompartir = (page: Page) =>
  page.getByRole('button', { name: 'Compartir producto', exact: true });

const dialogoCompartir = (page: Page) =>
  page.getByRole('dialog', { name: 'Compartir producto' });

async function abrirDialogoAdmin(page: Page): Promise<void> {
  await abrirProducto(page, 'ADMIN');
  await botonCompartir(page).click();
  await expect(dialogoCompartir(page)).toBeVisible();
}

async function esperarPreview(page: Page, modo: 'producto' | 'variante'): Promise<void> {
  await expect(
    dialogoCompartir(page).locator(`canvas[data-modo="${modo}"][data-estado="listo"]`),
  ).toBeVisible();
}

function verificarPng1080x1350(ruta: string): void {
  const bytes = readFileSync(ruta);
  expect(bytes.subarray(1, 4).toString('ascii')).toBe('PNG');
  expect(bytes.readUInt32BE(16)).toBe(1080);
  expect(bytes.readUInt32BE(20)).toBe(1350);
}

for (const producto of [productoPiloto, productoCortina]) {
  for (const rol of [null, 'CLIENTE', 'EMPLEADO'] as const) {
    test(`no muestra el botón de compartir para ${rol ?? 'visitante'} en ${producto.slug}`, async ({
      page,
    }) => {
      await abrirProducto(page, rol, producto);

      await expect(botonCompartir(page)).toHaveCount(0);
      await expect(page.getByRole('dialog', { name: 'Compartir producto' })).toHaveCount(0);
    });
  }
}

test('muestra el botón al ADMIN en Alambre y Cortina, y no en otro producto', async ({ page }) => {
  for (const producto of [productoPiloto, productoCortina]) {
    await page.unrouteAll();
    await abrirProducto(page, 'ADMIN', producto);
    await expect(botonCompartir(page)).toBeVisible();
  }

  await page.unrouteAll();
  await abrirProducto(page, 'ADMIN', otroProducto);
  await expect(botonCompartir(page)).toHaveCount(0);
});

test('el ADMIN descarga la imagen general del piloto como PNG 1080x1350', async ({ page }) => {
  await abrirDialogoAdmin(page);
  await expect(dialogoCompartir(page).getByRole('button', { name: 'Enviar producto' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await esperarPreview(page, 'producto');

  const descargaPromesa = page.waitForEvent('download');
  await dialogoCompartir(page).getByRole('button', { name: 'Descargar imagen' }).click();
  const descarga = await descargaPromesa;
  expect(descarga.suggestedFilename()).toBe('alambre-led-3-metros-producto.png');

  mkdirSync(CARPETA_IMAGENES, { recursive: true });
  const ruta = join(CARPETA_IMAGENES, 'alambre-led-3-metros-producto.png');
  await descarga.saveAs(ruta);
  verificarPng1080x1350(ruta);
});

test('el ADMIN descarga la variante actual como PNG 1080x1350', async ({ page }) => {
  await abrirDialogoAdmin(page);
  await dialogoCompartir(page).getByRole('button', { name: 'Enviar variante actual' }).click();
  await expect(
    dialogoCompartir(page).getByRole('button', { name: 'Enviar variante actual' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await esperarPreview(page, 'variante');

  const descargaPromesa = page.waitForEvent('download');
  await dialogoCompartir(page).getByRole('button', { name: 'Descargar imagen' }).click();
  const descarga = await descargaPromesa;
  expect(descarga.suggestedFilename()).toBe('alambre-led-3-metros-amarillo-calido.png');

  mkdirSync(CARPETA_IMAGENES, { recursive: true });
  const ruta = join(CARPETA_IMAGENES, 'alambre-led-3-metros-variante-actual.png');
  await descarga.saveAs(ruta);
  verificarPng1080x1350(ruta);
});

test('una carga lenta de la foto general no pisa la vista previa de la variante', async ({ page }) => {
  let liberarProducto: () => void = () => undefined;
  const productoBloqueado = new Promise<void>((resolve) => {
    liberarProducto = resolve;
  });
  let productoEntregado = false;

  await page.route('https://res.cloudinary.com/**/productos/nggw0g8yopkvoamdtbmq*', async (route) => {
    await productoBloqueado;
    const respuesta = await route.fetch();
    productoEntregado = true;
    await route.fulfill({ response: respuesta });
  });

  await abrirProducto(page, 'ADMIN');
  await botonCompartir(page).click();
  await expect(dialogoCompartir(page)).toBeVisible();
  await expect(
    dialogoCompartir(page).locator('canvas[data-modo="producto"][data-estado="generando"]'),
  ).toBeVisible();

  await dialogoCompartir(page).getByRole('button', { name: 'Enviar variante actual' }).click();
  await esperarPreview(page, 'variante');
  const canvas = dialogoCompartir(page).locator('canvas');
  const previewVariante = await canvas.evaluate((elemento) =>
    (elemento as HTMLCanvasElement).toDataURL('image/png'),
  );

  liberarProducto();
  await expect
    .poll(() => productoEntregado, { timeout: 10_000 })
    .toBe(true);
  await page.waitForTimeout(500);

  const previewTrasCargarProducto = await canvas.evaluate((elemento) =>
    (elemento as HTMLCanvasElement).toDataURL('image/png'),
  );
  expect(previewTrasCargarProducto).toBe(previewVariante);
});

test('el ADMIN copia los datos de producto y de variante sin stock ni disponibilidad', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGEN_APP });
  await abrirDialogoAdmin(page);
  await esperarPreview(page, 'producto');

  await dialogoCompartir(page).getByRole('button', { name: 'Copiar datos' }).click();
  await expect(dialogoCompartir(page).getByText('Datos copiados.')).toBeVisible();
  const textoProducto = await page.evaluate(() => navigator.clipboard.readText());
  expect(textoProducto).toBe(
    [
      'Alambre LED 3 Metros',
      'Desde Bs 5,00',
      'Colores: Amarillo Cálido, Blanco Frío',
      `${ORIGEN_APP}/productos/alambre-led-3-metros`,
    ].join('\n'),
  );
  expect(textoProducto).not.toMatch(/stock|disponib|agotad/i);

  await dialogoCompartir(page).getByRole('button', { name: 'Enviar variante actual' }).click();
  await esperarPreview(page, 'variante');
  await dialogoCompartir(page).getByRole('button', { name: 'Copiar datos' }).click();
  await expect(dialogoCompartir(page).getByText('Datos copiados.')).toBeVisible();
  const textoVariante = await page.evaluate(() => navigator.clipboard.readText());
  expect(textoVariante).toBe(
    [
      'Alambre LED 3 Metros',
      'Color: Amarillo Cálido',
      'Precio: Bs 5,00',
      'Presentación: Unidad',
      `${ORIGEN_APP}/productos/alambre-led-3-metros`,
    ].join('\n'),
  );
  expect(textoVariante).not.toMatch(/stock|disponib|agotad/i);
});

test('el ADMIN copia la imagen como PNG al portapapeles', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGEN_APP });
  await abrirDialogoAdmin(page);
  await esperarPreview(page, 'producto');

  await dialogoCompartir(page).getByRole('button', { name: 'Copiar imagen' }).click();
  await expect(dialogoCompartir(page).getByText('Imagen copiada.')).toBeVisible();
  const tipos = await page.evaluate(async () => {
    const elementos = await navigator.clipboard.read();
    return elementos.flatMap((elemento) => elemento.types);
  });
  expect(tipos).toContain('image/png');
});
