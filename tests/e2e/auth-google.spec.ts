import { expect, test, type Page } from 'playwright/test';
import { interceptarApi, responder, type UsuarioSesionE2E } from './support/api';

const usuarioGoogleSinTelefono: UsuarioSesionE2E = {
  id_usuario: 51,
  nombre: 'Gema',
  apellido: 'López',
  email: 'gema@example.test',
  telefono: null,
  avatarUrl: null,
  rol: 'CLIENTE',
  estado: 'Activo',
  emailVerificado: true,
  telefonoVerificado: false,
};

const usuarioGoogleConTelefono: UsuarioSesionE2E = {
  ...usuarioGoogleSinTelefono,
  id_usuario: 52,
  telefono: '+59171234567',
};

async function simularGoogle(page: Page) {
  await page.route('https://accounts.google.com/gsi/client', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: `
        window.google = {
          accounts: {
            id: {
              initialize: ({ callback }) => {
                window.__googleCallback = callback;
              },
              renderButton: (container) => {
                container.innerHTML = '<button type="button" id="fake-google">Continuar con Google</button>';
                container.querySelector('button').addEventListener('click', () => {
                  window.__googleCallback({ credential: 'google-e2e-credential' });
                });
              },
            },
          },
        };
      `,
    }),
  );
}

test('login con Google sin teléfono redirige a completar cuenta', async ({ page }) => {
  let body: Record<string, unknown> | undefined;
  await simularGoogle(page);
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (ruta.endsWith('/auth/refresh') && metodo === 'POST') {
      await responder(route, { statusCode: 401, message: 'Unauthorized' }, 401);
      return true;
    }
    if (ruta.endsWith('/auth/google') && metodo === 'POST') {
      body = route.request().postDataJSON() as Record<string, unknown>;
      await responder(route, { usuario: usuarioGoogleSinTelefono, accessToken: 'e2e-access-token' });
      return true;
    }
    return false;
  });

  await page.goto('/login');
  await page.locator('#fake-google').click();

  await expect(page).toHaveURL(/\/completar-cuenta$/);
  expect(body).toEqual({ credential: 'google-e2e-credential' });
});

test('registro con Google con teléfono redirige a perfil', async ({ page }) => {
  await simularGoogle(page);
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (ruta.endsWith('/auth/refresh') && metodo === 'POST') {
      await responder(route, { statusCode: 401, message: 'Unauthorized' }, 401);
      return true;
    }
    if (ruta.endsWith('/auth/google') && metodo === 'POST') {
      await responder(route, { usuario: usuarioGoogleConTelefono, accessToken: 'e2e-access-token' });
      return true;
    }
    if (ruta.endsWith('/pedidos/mios') && metodo === 'GET') {
      await responder(route, { data: [], meta: { page: 1, limit: 20, total: 0 } });
      return true;
    }
    return false;
  });

  await page.goto('/registro');
  await page.locator('#fake-google').click();

  await expect(page).toHaveURL(/\/perfil$/);
  await expect(page.getByRole('heading', { name: 'MI PERFIL' })).toBeVisible();
});

test('login con Google muestra el error del backend', async ({ page }) => {
  await simularGoogle(page);
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (ruta.endsWith('/auth/refresh') && metodo === 'POST') {
      await responder(route, { statusCode: 401, message: 'Unauthorized' }, 401);
      return true;
    }
    if (ruta.endsWith('/auth/google') && metodo === 'POST') {
      await responder(route, { message: 'Google no confirmó este correo electrónico' }, 403);
      return true;
    }
    return false;
  });

  await page.goto('/login');
  await page.locator('#fake-google').click();

  await expect(page.getByText('Google no confirmó este correo electrónico')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
