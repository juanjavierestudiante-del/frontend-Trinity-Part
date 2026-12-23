import { expect, test } from 'playwright/test';
import { interceptarApi, manejarSesion, responder } from './support/api';

const admin = {
  id_usuario: 1,
  nombre: 'Admin',
  apellido: null,
  email: 'admin@example.test',
  telefono: null,
  avatarUrl: null,
  rol: 'ADMIN',
  estado: 'Activo',
  emailVerificado: true,
  telefonoVerificado: false,
};

const imagenProducto = {
  idImagen: 20,
  idProducto: 1,
  url: 'https://res.cloudinary.com/demo/image/upload/v1/globos.jpg',
  principal: true,
  ordenImagen: 1,
};

const imagenRoja = {
  idImagen: 10,
  idVariante: 11,
  url: 'https://res.cloudinary.com/demo/image/upload/v1/rojo.jpg',
  principal: true,
  ordenImagen: 1,
};

const imagenAzul = {
  idImagen: 30,
  idVariante: 12,
  url: 'https://res.cloudinary.com/demo/image/upload/v1/azul.jpg',
  principal: true,
  ordenImagen: 1,
};

test('muestra la cobertura de imágenes y permite subir una imagen a una variante', async ({
  page,
}) => {
  const variantes = [
    {
      idVariante: 11,
      sku: 'P00001-001',
      valor: 'Rojo',
      visualValue: '#ff0000',
      estado: 'Activo',
      imagenes: [imagenRoja],
    },
    {
      idVariante: 12,
      sku: 'P00001-002',
      valor: 'Azul',
      visualValue: '#0000ff',
      estado: 'Activo',
      imagenes: [] as Array<typeof imagenAzul>,
    },
  ];

  const filtrosSolicitados: string[] = [];
  let subidas = 0;

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;

    if (ruta === '/admin/categorias' && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }

    if (ruta === '/admin/imagenes/galeria' && metodo === 'GET') {
      filtrosSolicitados.push(
        new URL(route.request().url()).searchParams.get('filtro') ?? 'todos',
      );
      const variantesConImagen = variantes.filter((v) => v.imagenes.length > 0).length;
      await responder(route, {
        data: [
          {
            idProducto: 1,
            nombre: 'Globos metálicos',
            slug: 'globos-metalicos',
            estado: 'Activo',
            categoria: { idCategoria: 3, nombre: 'Globos', slug: 'globos' },
            imagenes: [imagenProducto],
            variantes,
          },
          {
            idProducto: 2,
            nombre: 'Cintas',
            slug: 'cintas',
            estado: 'Activo',
            categoria: { idCategoria: 4, nombre: 'Cintas', slug: 'cintas' },
            imagenes: [],
            variantes: [
              {
                idVariante: 21,
                sku: 'P00002-001',
                valor: null,
                visualValue: null,
                estado: 'Activo',
                imagenes: [],
              },
            ],
          },
        ],
        meta: { page: 1, limit: 8, total: 2 },
        resumen: {
          productosTotal: 2,
          productosConImagen: 1,
          productosSinImagen: 1,
          variantesTotal: 3,
          variantesConImagen,
          variantesSinImagen: 3 - variantesConImagen,
        },
      });
      return true;
    }

    if (ruta === '/admin/imagenes/variante/12/multiples' && metodo === 'POST') {
      subidas += 1;
      variantes[1].imagenes = [imagenAzul];
      await responder(
        route,
        {
          imagenes: [imagenAzul],
          fallidas: [],
          totalExitosas: 1,
          totalFallidas: 0,
        },
        201,
      );
      return true;
    }

    return false;
  });

  await page.goto('/admin/imagenes');

  await expect(
    page.getByRole('heading', { name: 'Imágenes de productos y variantes' }),
  ).toBeVisible();
  const galeria = page.getByRole('region', { name: 'Galería de productos y variantes' });
  const cardGlobos = galeria.locator('article', { hasText: 'Globos metálicos' });
  const cardCintas = galeria.locator('article', { hasText: 'Cintas' });

  await expect(page.getByText('1 producto sin imagen')).toBeVisible();
  await expect(cardCintas.getByText('Producto sin imagen')).toBeVisible();
  await expect(cardCintas.getByText('Sin imagen', { exact: true }).first()).toBeVisible();
  await expect(cardGlobos.getByText('Variantes: 1 de 2 con imagen')).toBeVisible();
  await expect(cardGlobos.getByText('Sin imagen propia · usa la del producto')).toBeVisible();

  await page.getByRole('button', { name: 'Faltan imágenes' }).click();
  await expect(page.getByRole('button', { name: 'Faltan imágenes' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(() => filtrosSolicitados.at(-1)).toBe('faltantes');

  await page
    .getByRole('button', { name: 'Poner imagen a la variante Azul de Globos metálicos' })
    .click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo.getByRole('heading', { name: 'Imágenes de Azul · Globos metálicos' })).toBeVisible();

  await dialogo.locator('input[type="file"]').setInputFiles({
    name: 'azul.png',
    mimeType: 'image/png',
    buffer: Buffer.from('imagen-de-prueba'),
  });

  await expect(dialogo.getByText('Principal')).toBeVisible();
  expect(subidas).toBe(1);

  await dialogo.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(cardGlobos.getByText('Variantes: 2 de 2 con imagen')).toBeVisible();
  await expect(cardGlobos.getByText('Sin imagen propia · usa la del producto')).toHaveCount(0);
});
