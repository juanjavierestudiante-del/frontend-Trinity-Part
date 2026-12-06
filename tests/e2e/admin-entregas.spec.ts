import { expect, test, type Page } from 'playwright/test';
import { interceptarApi, manejarSesion, responder } from './support/api';

const admin = {
  id_usuario: 1,
  nombre: 'Admin',
  apellido: null,
  email: 'admin@example.test',
  telefono: '+59170000000',
  avatarUrl: null,
  rol: 'ADMIN',
  estado: 'Activo',
  emailVerificado: true,
  telefonoVerificado: false,
};

const puntos = [
  { idPuntoEntrega: 1, nombre: 'Plaza Bolivia', descripcion: null, referencia: 'Frente a la plaza', estado: 'Activo', orden: 1, tipo: 'PUNTO_ENTREGA' },
  { idPuntoEntrega: 2, nombre: 'Recojo en tienda', descripcion: null, referencia: null, estado: 'Activo', orden: 2, tipo: 'RECOJO_TIENDA' },
  { idPuntoEntrega: 3, nombre: 'Punto inactivo', descripcion: null, referencia: null, estado: 'Inactivo', orden: 3, tipo: 'PUNTO_ENTREGA' },
];

const configuracion = {
  id: 1,
  deliveryHabilitado: true,
  montoMinimoDelivery: '150',
  mensajeDelivery: null,
};

async function preparar(page: Page) {
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;

    if (ruta.endsWith('/admin/puntos-entrega') && metodo === 'GET') {
      await responder(route, { data: puntos, meta: { page: 1, limit: 20, total: puntos.length } });
      return true;
    }

    if (ruta.endsWith('/admin/configuracion-entrega') && metodo === 'GET') {
      await responder(route, { data: configuracion });
      return true;
    }

    if (ruta.endsWith('/admin/puntos-entrega') && metodo === 'POST') {
      await responder(route, { data: { ...puntos[0], idPuntoEntrega: 4, nombre: 'Nuevo punto' } }, 201);
      return true;
    }

    if (/\/admin\/puntos-entrega\/\d+$/.test(ruta) && metodo === 'PATCH') {
      await responder(route, { data: puntos[0] });
      return true;
    }

    if (ruta.endsWith('/admin/configuracion-entrega') && metodo === 'PATCH') {
      await responder(route, {
        data: { ...configuracion, deliveryHabilitado: false, montoMinimoDelivery: '200', mensajeDelivery: 'Pausado' },
      });
      return true;
    }

    return false;
  });

  await page.goto('/admin/entregas');
  await expect(page).toHaveURL(/\/admin\/entregas$/);
  await expect(page.getByRole('heading', { name: 'Entregas' })).toBeVisible();
}

test('admin gestiona puntos y configuración de delivery', async ({ page }) => {
  await preparar(page);
  await expect(page.getByText('Punto de entrega', { exact: true })).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Recojo en tienda' })).toBeVisible();
  await expect(page.getByText('Inactivo', { exact: true })).toBeVisible();
  await expect(page.getByText('Eliminar', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Agregar punto' }).click();
  await page.getByLabel('Nombre').fill('Nuevo punto');
  await page.getByLabel('Orden').fill('4');
  await page.getByRole('button', { name: 'Guardar punto' }).click();
  await expect(page.getByText('Punto de entrega creado.')).toBeVisible();

  await page.getByTitle('Editar Plaza Bolivia').click();
  await page.getByLabel('Orden').fill('8');
  await page.getByRole('button', { name: 'Guardar punto' }).click();
  await expect(page.getByText('Punto de entrega actualizado.')).toBeVisible();

  await page.getByLabel('Delivery habilitado').uncheck();
  await page.getByLabel('Monto mínimo para delivery').fill('200');
  await page.getByLabel('Mensaje de delivery (opcional)').fill('Pausado');
  await page.getByRole('button', { name: 'Guardar configuración' }).click();
  await expect(page.getByText('Configuración de delivery guardada.')).toBeVisible();
});

test('mantiene la gestión de entregas sin desborde en tamaños objetivo', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1366, height: 768 }]) {
    await page.setViewportSize(viewport);
    await preparar(page);
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
  }
});
