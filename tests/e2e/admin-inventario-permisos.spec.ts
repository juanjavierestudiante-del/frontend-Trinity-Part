import { expect, test, type Page } from 'playwright/test';
import {
  interceptarApi,
  responder,
  type UsuarioSesionE2E,
} from './support/api';

const admin: UsuarioSesionE2E = {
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

const empleado: UsuarioSesionE2E = {
  ...admin,
  id_usuario: 2,
  nombre: 'Empleado',
  email: 'empleado@example.test',
  rol: 'EMPLEADO',
};

const filaInventario = (tieneRegistro: boolean) => ({
  idProducto: 1,
  producto: 'Globo Cromado',
  productoInfo: { idProducto: 1, nombre: 'Globo Cromado' },
  idVariante: 2,
  sku: 'GLO-001',
  marca: 'Trinity',
  unidad: null,
  estado: 'Activo',
  stockActual: tieneRegistro ? 120 : 0,
  stockMinimo: 10,
  stockMaximo: 200,
  tieneRegistro,
  atributoPrincipal: { nombre: 'Color', valor: 'Dorado' },
  inventario: { stockActual: 120, stockMinimo: 10, stockMaximo: 200 },
  presentaciones: [
    { idPresentacion: 1, nombre: 'Pack x50', cantidadBase: 50, principal: true, disponible: 2 },
  ],
});

async function preparar(page: Page, usuario: UsuarioSesionE2E, tieneRegistro: boolean) {
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (ruta.endsWith('/auth/refresh') && metodo === 'POST') {
      await responder(route, { usuario, accessToken: 'e2e-access-token' });
      return true;
    }
    if (ruta.endsWith('/admin/inventario') && metodo === 'GET') {
      await responder(route, {
        items: [filaInventario(tieneRegistro)],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });
      return true;
    }
    if (ruta.endsWith('/admin/inventario/alertas') && metodo === 'GET') {
      await responder(route, []);
      return true;
    }
    return false;
  });

  await page.goto('/admin/inventario');
  await expect(page).toHaveURL(/\/admin\/inventario$/);
  await expect(page.getByRole('heading', { name: 'Inventario físico' })).toBeVisible();
}

test('EMPLEADO ve el inventario en solo lectura y sin acciones de escritura', async ({ page }) => {
  await preparar(page, empleado, true);

  await expect(page.getByRole('article')).toBeVisible();
  await expect(page.getByRole('button', { name: '+ Agregar', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '− Quitar', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ajustar', exact: true })).toHaveCount(0);
  await expect(page.getByText('Solo lectura: tu rol no puede modificar el inventario.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver movimientos' })).toBeVisible();

  await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Productos' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Inventario' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Pedidos' })).toBeVisible();
});

test('ADMIN no ve acciones de ajuste para una variante sin registro', async ({ page }) => {
  await preparar(page, admin, false);

  await expect(page.getByRole('article')).toBeVisible();
  await expect(page.getByText('Sin registro de inventario: no hay acciones de ajuste disponibles.')).toBeVisible();
  await expect(page.getByRole('button', { name: '+ Agregar', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '− Quitar', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ajustar', exact: true })).toHaveCount(0);

  await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Productos' })).toBeVisible();
});
