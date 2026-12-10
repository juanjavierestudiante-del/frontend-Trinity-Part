import { expect, test, type Page } from 'playwright/test';
import {
  interceptarApi,
  responder,
  type UsuarioSesionE2E,
} from './support/api';

const usuarioConTelefono: UsuarioSesionE2E = {
  id_usuario: 41,
  nombre: 'Ana',
  apellido: 'Pérez',
  email: 'ana@example.test',
  telefono: '+59171234567',
  avatarUrl: null,
  rol: 'CLIENTE',
  estado: 'Activo',
  emailVerificado: true,
  telefonoVerificado: false,
};

const usuarioSinTelefono: UsuarioSesionE2E = {
  ...usuarioConTelefono,
  id_usuario: 42,
  telefono: null,
};

async function esperarPerfil(page: Page) {
  await page.goto('/perfil');
  await expect(page).toHaveURL(/\/perfil$/);
  await expect(page.getByRole('heading', { name: 'MI PERFIL' })).toBeVisible();
}

test('PATCH /auth/profile renueva la sesión una vez y reintenta la petición', async ({ page }) => {
  let refreshCount = 0;
  let profileCount = 0;

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (ruta.endsWith('/auth/refresh') && metodo === 'POST') {
      refreshCount += 1;
      await responder(route, { usuario: usuarioConTelefono, accessToken: 'e2e-access-token' });
      return true;
    }

    if (ruta.endsWith('/pedidos/mios') && metodo === 'GET') {
      await responder(route, { data: [], meta: { page: 1, limit: 20, total: 0 } });
      return true;
    }

    if (ruta.endsWith('/auth/profile') && metodo === 'PATCH') {
      profileCount += 1;
      if (profileCount === 1) {
        await responder(route, { statusCode: 401, message: 'Unauthorized', error: 'Unauthorized' }, 401);
        return true;
      }
      await responder(route, {
        usuario: { ...usuarioConTelefono, nombre: 'Ana María' },
        accessToken: 'e2e-access-token-renovado',
      });
      return true;
    }

    return false;
  });

  await esperarPerfil(page);
  expect(refreshCount).toBe(1);

  await page.getByRole('button', { name: 'Editar información' }).click();
  await page.getByLabel('Nombre').fill('Ana María');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();

  await expect(page.getByText('Tus datos fueron actualizados.')).toBeVisible();
  expect(profileCount).toBe(2);
  expect(refreshCount).toBe(2);
});

test('completar cuenta usa PATCH /auth/profile y no /auth/complete-profile', async ({ page }) => {
  let body: Record<string, unknown> | undefined;
  let completeProfileCalls = 0;

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (ruta.endsWith('/auth/refresh') && metodo === 'POST') {
      await responder(route, { usuario: usuarioSinTelefono, accessToken: 'e2e-access-token' });
      return true;
    }

    if (ruta.endsWith('/auth/complete-profile')) {
      completeProfileCalls += 1;
      await responder(route, { message: 'No debería usarse' }, 404);
      return true;
    }

    if (ruta.endsWith('/auth/profile') && metodo === 'PATCH') {
      body = route.request().postDataJSON() as Record<string, unknown>;
      await responder(route, {
        usuario: { ...usuarioSinTelefono, telefono: '+59171234567' },
        accessToken: 'e2e-access-token',
      });
      return true;
    }

    if (ruta.endsWith('/pedidos/mios') && metodo === 'GET') {
      await responder(route, { data: [], meta: { page: 1, limit: 20, total: 0 } });
      return true;
    }

    return false;
  });

  await page.goto('/completar-cuenta');
  await expect(page.getByRole('heading', { name: 'Completa tu cuenta' })).toBeVisible();
  await page.getByLabel('Teléfono').fill('71234567');
  await page.getByRole('button', { name: 'Guardar y continuar' }).click();

  await expect(page).toHaveURL(/\/perfil$/);
  expect(body).toEqual({ telefono: '71234567' });
  expect(completeProfileCalls).toBe(0);
  await expect(page.locator('dd').filter({ hasText: '+59171234567' })).toBeVisible();
});
