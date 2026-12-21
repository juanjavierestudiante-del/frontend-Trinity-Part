import { expect, test, type Page } from 'playwright/test';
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

const producto = {
  idProducto: 1,
  idCategoria: 1,
  idAtributoPrincipal: null,
  idListaPrincipal: 1,
  nombre: 'Globo de prueba',
  slug: 'globo-de-prueba',
  descripcionCorta: null,
  descripcion: null,
  destacado: false,
  rating: null,
  metaTitulo: null,
  metaDescripcion: null,
  estado: 'Activo',
  motivoDesactivacion: null,
  idUsuarioDesactivo: null,
  fechaDesactivacion: null,
  fechaRegistro: '2026-12-01T10:00:00.000Z',
  fechaActualizacion: '2026-12-01T10:00:00.000Z',
  fechaPublicacion: null,
  categoria: { idCategoria: 1, nombre: 'Globos', slug: 'globos' },
  atributoPrincipal: null,
  imagenes: [],
  variantes: [],
  listaPrecios: [],
  precioDesde: null,
  tieneVariacionPrecio: false,
};

const pack = {
  idPresentacion: 1,
  idProducto: 1,
  nombre: 'Pack x100',
  unidadesReferencia: 100,
  salto: 100,
  minimo: 100,
  principal: true,
  orden: 1,
  estado: 'Activo',
  fechaCreacion: '2026-12-01T10:00:00.000Z',
  fechaActualizacion: '2026-12-01T10:00:00.000Z',
  idPrecioPrincipal: 1,
  precioPrincipal: '0.6800',
  estadoPrecioPrincipal: 'Activo',
};

const tier = {
  ...pack,
  idPresentacion: 2,
  nombre: 'Desde 60 unidades',
  unidadesReferencia: 1,
  salto: 1,
  minimo: 60,
  principal: false,
  orden: 2,
  idPrecioPrincipal: 2,
  precioPrincipal: '6.8300',
};

const unit = {
  ...pack,
  idPresentacion: 3,
  nombre: 'Unidad',
  unidadesReferencia: 1,
  salto: 1,
  minimo: 1,
  principal: false,
  orden: 3,
  idPrecioPrincipal: 3,
  precioPrincipal: '5.0000',
};

const lista = {
  idListaPrecio: 1,
  idProducto: 1,
  nombre: 'Principal',
  orden: 0,
  estado: 'Activo',
  esPrincipal: true,
  fechaCreacion: '2026-12-01T10:00:00.000Z',
  fechaActualizacion: '2026-12-01T10:00:00.000Z',
};

const precios = [
  {
    idPrecio: 1,
    idListaPrecio: 1,
    idPresentacion: 1,
    presentacionNombre: 'Pack x100',
    precioUnitario: '0.6800',
    estado: 'Activo',
  },
  {
    idPrecio: 2,
    idListaPrecio: 1,
    idPresentacion: 2,
    presentacionNombre: 'Desde 60 unidades',
    precioUnitario: '6.8300',
    estado: 'Activo',
  },
  {
    idPrecio: 3,
    idListaPrecio: 1,
    idPresentacion: 3,
    presentacionNombre: 'Unidad',
    precioUnitario: '5.0000',
    estado: 'Activo',
  },
];

interface Escrituras {
  presentaciones: Array<Record<string, unknown>>;
  patchPresentacion: Array<{ id: string; body: Record<string, unknown> }>;
  precios: Array<Record<string, unknown>>;
  patchPrecio: Array<{ id: string; body: Record<string, unknown> }>;
}

async function prepararAdmin(page: Page): Promise<Escrituras> {
  const escrituras: Escrituras = {
    presentaciones: [],
    patchPresentacion: [],
    precios: [],
    patchPrecio: [],
  };

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;

    if (ruta === '/admin/categorias' && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta === '/admin/atributos' && metodo === 'GET') {
      await responder(route, { data: [], meta: { page: 1, limit: 50, total: 0 } });
      return true;
    }
    if (ruta === '/admin/productos/1' && metodo === 'GET') {
      await responder(route, { data: producto });
      return true;
    }
    if (ruta === '/admin/productos/1/presentaciones' && metodo === 'GET') {
      await responder(route, { data: [pack, tier, unit] });
      return true;
    }
    if (ruta === '/admin/productos/1/presentaciones' && metodo === 'POST') {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      escrituras.presentaciones.push(body);
      await responder(route, { data: { ...pack, ...body, idPresentacion: 99 } }, 201);
      return true;
    }
    if (/^\/admin\/productos\/1\/presentaciones\/\d+$/.test(ruta) && metodo === 'PATCH') {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      const id = ruta.split('/').at(-1) ?? '';
      escrituras.patchPresentacion.push({ id, body });
      await responder(route, { data: { ...pack, ...body } });
      return true;
    }
    if (ruta === '/admin/productos/1/listas-precio' && metodo === 'GET') {
      await responder(route, { data: [lista] });
      return true;
    }
    if (ruta === '/admin/productos/1/listas-precio/1/precios' && metodo === 'GET') {
      await responder(route, { data: precios });
      return true;
    }
    if (ruta === '/admin/productos/1/listas-precio/1/precios' && metodo === 'POST') {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      escrituras.precios.push(body);
      await responder(
        route,
        {
          data: {
            idPrecio: 99,
            idListaPrecio: 1,
            idPresentacion: body.idPresentacion,
            presentacionNombre: 'Pack x100',
            precioUnitario: body.precioUnitario,
            estado: 'Activo',
          },
        },
        201,
      );
      return true;
    }
    if (/^\/admin\/productos\/1\/listas-precio\/1\/precios\/\d+$/.test(ruta) && metodo === 'PATCH') {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      const id = ruta.split('/').at(-1) ?? '';
      escrituras.patchPrecio.push({ id, body });
      await responder(route, { data: { ...precios[0], ...body } });
      return true;
    }

    return false;
  });

  await page.goto('/admin/productos/1');
  await expect(page.getByRole('heading', { name: 'Globo de prueba' })).toBeVisible();
  return escrituras;
}

test('muestra precios comerciales y crea un pack convirtiendo a precio unitario', async ({ page }) => {
  const escrituras = await prepararAdmin(page);
  await page.getByRole('tab', { name: 'Presentaciones' }).click();

  await expect(page.getByText('Bs. 68.00 por Pack x100')).toBeVisible();
  await expect(page.getByText('Bs. 6.83 por unidad · desde 60 unidades')).toBeVisible();
  await expect(page.getByText('Bs. 5.00 por unidad')).toBeVisible();

  await page.getByRole('button', { name: 'Nueva presentación' }).click();
  await page.getByRole('button', { name: 'Paquete', exact: true }).click();
  await page.getByLabel(/Nombre/).fill('Pack x100 nuevo');
  await page.getByLabel(/Unidades por paquete/).fill('100');
  await page.getByLabel(/Mínimo \(paquetes\)/).fill('1');
  await page.getByLabel(/Salto \(paquetes\)/).fill('1');
  await page.getByLabel(/Precio por paquete/).fill('68');
  await expect(page.getByText(/Precio unitario de referencia: Bs\. 0\.6800/)).toBeVisible();
  await page.getByRole('button', { name: 'Crear presentación' }).click();

  await expect.poll(() => escrituras.presentaciones.length).toBe(1);
  expect(escrituras.presentaciones[0]).toMatchObject({
    nombre: 'Pack x100 nuevo',
    unidadesReferencia: 100,
    salto: 100,
    minimo: 100,
    precioComercial: '68',
  });
});

test('editar un pack sin tocar el precio no reenvía precioPrincipal', async ({ page }) => {
  const escrituras = await prepararAdmin(page);
  await page.getByRole('tab', { name: 'Presentaciones' }).click();
  await page.locator('[data-presentacion-id="1"]').getByRole('button', { name: 'Editar' }).click();

  const precio = page.getByLabel(/Precio por paquete/);
  await expect(precio).toHaveValue('68');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();

  await expect.poll(() => escrituras.patchPresentacion.length).toBe(1);
  expect(escrituras.patchPresentacion[0].body).not.toHaveProperty('precioComercial');

  await page.locator('[data-presentacion-id="1"]').getByRole('button', { name: 'Editar' }).click();
  await page.getByLabel(/Precio por paquete/).fill('69');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();

  await expect.poll(() => escrituras.patchPresentacion.length).toBe(2);
  expect(escrituras.patchPresentacion[1].body).toMatchObject({ precioComercial: '69' });
});

test('acepta un precio de docena no representable exactamente como precio unitario', async ({ page }) => {
  const escrituras = await prepararAdmin(page);
  await page.getByRole('tab', { name: 'Presentaciones' }).click();
  await page.getByRole('button', { name: 'Nueva presentación' }).click();
  await page.getByRole('button', { name: 'Paquete', exact: true }).click();
  await page.getByLabel(/Nombre/).fill('docena');
  await page.getByLabel(/Unidades por paquete/).fill('12');
  await page.getByLabel(/Mínimo \(paquetes\)/).fill('1');
  await page.getByLabel(/Salto \(paquetes\)/).fill('1');
  await page.getByLabel(/Precio por paquete/).fill('8');
  await expect(page.getByText(/Precio unitario de referencia: Bs\. 0\.6667/)).toBeVisible();
  await page.getByRole('button', { name: 'Crear presentación' }).click();

  await expect.poll(() => escrituras.presentaciones.length).toBe(1);
  expect(escrituras.presentaciones[0]).toMatchObject({
    nombre: 'docena',
    unidadesReferencia: 12,
    salto: 12,
    minimo: 12,
    precioComercial: '8',
  });
});

test('las listas capturan precio por paquete y convierten al guardar', async ({ page }) => {
  const escrituras = await prepararAdmin(page);
  await page.getByRole('tab', { name: 'Listas de precios' }).click();
  await page.getByRole('button', { name: 'Ver precios' }).click();

  const formPrecio = page.locator('form').filter({ hasText: 'Asignar precio' });
  await formPrecio.getByLabel('Presentación').selectOption('1');
  await formPrecio.getByLabel('Bs por paquete').fill('68');
  await formPrecio.getByRole('button', { name: 'Asignar precio' }).click();

  await expect.poll(() => escrituras.precios.length).toBe(1);
  expect(escrituras.precios[0]).toMatchObject({ idPresentacion: 1, precioComercial: '68' });

  const fila = page.locator('[data-precio-id="1"]');
  await expect(fila.getByLabel('Bs por paquete')).toHaveValue('68');
  await fila.getByRole('button', { name: 'Guardar' }).click();
  await expect.poll(() => escrituras.patchPrecio.length).toBe(0);

  await fila.getByLabel('Bs por paquete').fill('69');
  await fila.getByRole('button', { name: 'Guardar' }).click();
  await expect.poll(() => escrituras.patchPrecio.length).toBe(1);
  expect(escrituras.patchPrecio[0].body).toMatchObject({ precioComercial: '69' });
});
