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
const CARPETA_COLORES = join(process.cwd(), 'test-results', 'compartir-colores');
const ORIGEN_APP = 'http://127.0.0.1:5175';

const productoAlambre: ProductoPublicoDetalle = {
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

const fotosCortina = {
  dorado: [
    {
      idImagen: 4,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1788785440/variantes/mue9q3w5fnh0acghiglj.jpg',
      principal: true,
      orden: 1,
    },
  ],
  morado: [
    {
      idImagen: 10,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1788785478/variantes/qcchryetfoguivhmkphq.jpg',
      principal: true,
      orden: 1,
    },
  ],
  rojo: [
    {
      idImagen: 8,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1788785472/variantes/qvvkwdk7cdhrsekl4diq.jpg',
      principal: true,
      orden: 1,
    },
    {
      idImagen: 9,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1788785473/variantes/ilgzx20l4na2pr9ndyp2.jpg',
      principal: false,
      orden: 2,
    },
  ],
  rosa: [
    {
      idImagen: 7,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1788785460/variantes/glmo4hbjeblxnsmy04ro.jpg',
      principal: true,
      orden: 1,
    },
  ],
  verde: [
    {
      idImagen: 5,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1788785448/variantes/abu360nflixgivogj3fv.jpg',
      principal: true,
      orden: 1,
    },
    {
      idImagen: 6,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1788785448/variantes/zs4edyogsqvkdrm8w0g1.jpg',
      principal: false,
      orden: 2,
    },
  ],
};

const varianteCortina = (
  idVariante: number,
  color: string,
  hex: string | null,
  imagenes: ProductoPublicoDetalle['variantes'][number]['imagenes'],
): ProductoPublicoDetalle['variantes'][number] => ({
  idVariante,
  sku: `P00006-${String(idVariante).padStart(3, '0')}`,
  idListaPrecio: 5,
  valor: { idValor: idVariante, valor: color, visualValue: hex },
  stockActual: 0,
  imagenes,
});

const productoCortina: ProductoPublicoDetalle = {
  idProducto: 6,
  slug: 'cortina-metalica-2m-x-1m',
  nombre: 'Cortina Metálica 2m x 1m',
  descripcionCorta: 'Cortina metálica de 2 m por 1 m.',
  descripcion:
    'Cortina metálica de 2 metros por 1 metro, ideal para decorar fondos y paredes en fiestas y eventos.',
  destacado: false,
  rating: null,
  categoria: { idCategoria: 3, nombre: 'Cortinas Metálicas', slug: 'cortinas-metalicas' },
  imagenes: [
    {
      idImagen: 3,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1788785400/productos/qandsz2npmoft4hzuclx.jpg',
      principal: true,
      orden: 1,
    },
    {
      idImagen: 4,
      url: 'https://res.cloudinary.com/dslh6rwix/image/upload/v1788785401/productos/jeth9jv0iegwqqs5lxqr.jpg',
      principal: false,
      orden: 2,
    },
  ],
  presentaciones: [
    {
      idPresentacion: 5,
      nombre: 'Unidad',
      unidadesReferencia: 1,
      salto: 1,
      minimo: 1,
      principal: true,
      orden: 1,
    },
  ],
  precioUnitarioDesde: '10.0000',
  variantes: [
    varianteCortina(28, 'Azul', '#0057FF', []),
    varianteCortina(29, 'Blanco', null, []),
    varianteCortina(30, 'Celeste', null, []),
    varianteCortina(31, 'Dorado', '#D4AF37', fotosCortina.dorado),
    varianteCortina(32, 'Fucsia', '#D81B60', []),
    varianteCortina(33, 'Morado', null, fotosCortina.morado),
    varianteCortina(34, 'Negro', null, []),
    varianteCortina(35, 'Plateado', '#C0C0C0', []),
    varianteCortina(36, 'Rojo', '#E53935', fotosCortina.rojo),
    varianteCortina(37, 'Rosa', '#FD2B9B', fotosCortina.rosa),
    varianteCortina(38, 'Rosa Gold', null, []),
    varianteCortina(39, 'Verde', '#00A651', fotosCortina.verde),
  ],
  listasPrecio: [
    {
      idListaPrecio: 5,
      nombre: 'Principal',
      orden: 1,
      esPrincipal: true,
      precios: [
        {
          idPresentacion: 5,
          precioUnitario: '10.0000',
          precioReferencia: '10.0000',
          disponible: true,
        },
      ],
    },
  ],
};

const otroProducto: ProductoPublicoDetalle = {
  ...productoAlambre,
  idProducto: 5,
  slug: 'otro-producto',
  nombre: 'Otro producto',
  imagenes: [],
  variantes: [],
};

const productoConFotoEnVariante: ProductoPublicoDetalle = {
  ...productoAlambre,
  idProducto: 99,
  slug: 'producto-con-foto-en-variante',
  nombre: 'Producto con foto en variante',
  imagenes: [],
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
  producto: ProductoPublicoDetalle = productoAlambre,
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
  producto: ProductoPublicoDetalle = productoAlambre,
): Promise<void> {
  await prepararPagina(page, rol, producto);
  await page.goto(`/productos/${producto.slug}`);
  await expect(page.getByRole('heading', { name: producto.nombre, level: 1 })).toBeVisible();
}

const botonCompartir = (page: Page) =>
  page.getByRole('button', { name: 'Compartir producto', exact: true });

const dialogoCompartir = (page: Page) =>
  page.getByRole('dialog', { name: 'Compartir producto' });

async function abrirDialogoAdmin(
  page: Page,
  producto: ProductoPublicoDetalle = productoAlambre,
): Promise<void> {
  await abrirProducto(page, 'ADMIN', producto);
  await botonCompartir(page).click();
  await expect(dialogoCompartir(page)).toBeVisible();
}

async function esperarPreview(
  page: Page,
  modo: 'producto' | 'variante' | 'colores',
  pagina?: number,
): Promise<void> {
  const selectorPagina = pagina === undefined ? '' : `[data-pagina="${pagina}"]`;
  await expect(
    dialogoCompartir(page).locator(
      `canvas[data-modo="${modo}"]${selectorPagina}[data-estado="listo"]`,
    ),
  ).toBeVisible();
}

function verificarPng1080x1350(ruta: string): void {
  const bytes = readFileSync(ruta);
  expect(bytes.subarray(1, 4).toString('ascii')).toBe('PNG');
  expect(bytes.readUInt32BE(16)).toBe(1080);
  expect(bytes.readUInt32BE(20)).toBe(1350);
}

for (const producto of [productoAlambre, productoCortina]) {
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

test('muestra el botón al ADMIN en todos los productos', async ({ page }) => {
  for (const producto of [productoAlambre, productoCortina, otroProducto]) {
    await page.unrouteAll();
    await abrirProducto(page, 'ADMIN', producto);
    await expect(botonCompartir(page)).toBeVisible();
  }
});

test('el ADMIN comparte un producto distinto si la foto solo está en una variante', async ({
  page,
}) => {
  await abrirDialogoAdmin(page, productoConFotoEnVariante);
  await expect(
    dialogoCompartir(page).getByRole('button', { name: 'Enviar producto' }),
  ).toBeEnabled();
  await esperarPreview(page, 'producto');
});

test('el ADMIN descarga la imagen general del producto como PNG 1080x1350', async ({ page }) => {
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

test('el ADMIN descarga la lámina de colores de Alambre como PNG 1080x1350', async ({ page }) => {
  await abrirDialogoAdmin(page);
  await dialogoCompartir(page).getByRole('button', { name: 'Enviar colores' }).click();
  await expect(
    dialogoCompartir(page).getByRole('button', { name: 'Enviar colores' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await esperarPreview(page, 'colores', 1);
  await expect(dialogoCompartir(page).getByText(/^Página \d+ de \d+$/)).toHaveCount(0);

  const descargaPromesa = page.waitForEvent('download');
  await dialogoCompartir(page).getByRole('button', { name: 'Descargar imagen' }).click();
  const descarga = await descargaPromesa;
  expect(descarga.suggestedFilename()).toBe('alambre-led-3-metros-colores-1.png');

  mkdirSync(CARPETA_COLORES, { recursive: true });
  const ruta = join(CARPETA_COLORES, 'alambre-led-3-metros-colores-1.png');
  await descarga.saveAs(ruta);
  verificarPng1080x1350(ruta);
});

test('el ADMIN recorre y descarga las 3 láminas de colores de Cortina', async ({ page }) => {
  await abrirDialogoAdmin(page, productoCortina);
  await dialogoCompartir(page).getByRole('button', { name: 'Enviar colores' }).click();
  await esperarPreview(page, 'colores', 1);
  await expect(dialogoCompartir(page).getByText('Página 1 de 3')).toBeVisible();
  await expect(dialogoCompartir(page).getByRole('button', { name: 'Página anterior' })).toBeDisabled();

  await dialogoCompartir(page).getByRole('button', { name: 'Página siguiente' }).click();
  await esperarPreview(page, 'colores', 2);
  await expect(dialogoCompartir(page).getByText('Página 2 de 3')).toBeVisible();

  await dialogoCompartir(page).getByRole('button', { name: 'Página siguiente' }).click();
  await esperarPreview(page, 'colores', 3);
  await expect(dialogoCompartir(page).getByText('Página 3 de 3')).toBeVisible();
  await expect(dialogoCompartir(page).getByRole('button', { name: 'Página siguiente' })).toBeDisabled();

  mkdirSync(CARPETA_COLORES, { recursive: true });
  const nombres: string[] = [];
  const guardados: Promise<void>[] = [];
  page.on('download', (descarga) => {
    nombres.push(descarga.suggestedFilename());
    guardados.push(descarga.saveAs(join(CARPETA_COLORES, descarga.suggestedFilename())));
  });

  await dialogoCompartir(page).getByRole('button', { name: 'Descargar todas (3 PNG)' }).click();
  await expect(dialogoCompartir(page).getByText('3 láminas descargadas.')).toBeVisible({
    timeout: 15000,
  });
  await expect.poll(() => nombres.length, { timeout: 15000 }).toBe(3);
  await Promise.all(guardados);

  expect(nombres).toEqual([
    'cortina-metalica-2m-x-1m-colores-1.png',
    'cortina-metalica-2m-x-1m-colores-2.png',
    'cortina-metalica-2m-x-1m-colores-3.png',
  ]);
  for (const nombre of nombres) {
    verificarPng1080x1350(join(CARPETA_COLORES, nombre));
  }
});

test('Copiar datos en Enviar colores incluye los 12 colores de Cortina en orden y sin stock', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGEN_APP });
  await abrirDialogoAdmin(page, productoCortina);
  await dialogoCompartir(page).getByRole('button', { name: 'Enviar colores' }).click();
  await esperarPreview(page, 'colores', 1);

  await dialogoCompartir(page).getByRole('button', { name: 'Copiar datos' }).click();
  await expect(dialogoCompartir(page).getByText('Datos copiados.')).toBeVisible();
  const texto = await page.evaluate(() => navigator.clipboard.readText());
  expect(texto).toBe(
    [
      'Cortina Metálica 2m x 1m',
      'Colores:',
      '• Azul — Bs 10,00',
      '• Blanco — Bs 10,00',
      '• Celeste — Bs 10,00',
      '• Dorado — Bs 10,00',
      '• Fucsia — Bs 10,00',
      '• Morado — Bs 10,00',
      '• Negro — Bs 10,00',
      '• Plateado — Bs 10,00',
      '• Rojo — Bs 10,00',
      '• Rosa — Bs 10,00',
      '• Rosa Gold — Bs 10,00',
      '• Verde — Bs 10,00',
      `${ORIGEN_APP}/productos/cortina-metalica-2m-x-1m`,
    ].join('\n'),
  );
  expect(texto).not.toMatch(/stock|disponib|agotad/i);
});

test('un color sin precio se incluye en la lámina y se identifica al copiar los datos', async ({
  page,
  context,
}) => {
  const productoSinPrecio: ProductoPublicoDetalle = {
    ...productoAlambre,
    variantes: [
      productoAlambre.variantes[0],
      { ...productoAlambre.variantes[1], idListaPrecio: 8 },
    ],
    listasPrecio: [
      ...productoAlambre.listasPrecio,
      {
        idListaPrecio: 8,
        nombre: 'Sin precio',
        orden: 2,
        esPrincipal: false,
        precios: [
          {
            idPresentacion: 9,
            precioUnitario: null,
            precioReferencia: null,
            disponible: false,
          },
        ],
      },
    ],
  };
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGEN_APP });
  await abrirDialogoAdmin(page, productoSinPrecio);
  await dialogoCompartir(page).getByRole('button', { name: 'Enviar colores' }).click();
  await esperarPreview(page, 'colores', 1);

  await dialogoCompartir(page).getByRole('button', { name: 'Copiar datos' }).click();
  await expect(dialogoCompartir(page).getByText('Datos copiados.')).toBeVisible();
  const texto = await page.evaluate(() => navigator.clipboard.readText());
  expect(texto).toBe(
    [
      'Alambre LED 3 Metros',
      'Colores:',
      '• Amarillo Cálido — Bs 5,00',
      '• Blanco Frío — Precio no disponible',
      `${ORIGEN_APP}/productos/alambre-led-3-metros`,
    ].join('\n'),
  );
  expect(texto).not.toMatch(/stock|agotad/i);
});
