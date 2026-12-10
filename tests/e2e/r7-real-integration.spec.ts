/**
 * Real browser integration test. It is skipped unless explicitly enabled.
 *
 * Prerequisites (not run in CI):
 *   R7_REAL_API=1
 *   R7_ADMIN_EMAIL / R7_ADMIN_PASSWORD (ADMIN user present in the target DB)
 *   A backend already running against a disposable database with seed data,
 *   and a Vite dev server whose VITE_API_URL points to that backend.
 *
 * The client flow creates a throwaway account with a random password; the
 * ADMIN flow reads its credentials from the environment. No secrets are stored
 * in this file.
 */
import { expect, test } from 'playwright/test';

const realApi = process.env.R7_REAL_API === '1';
const adminEmail = process.env.R7_ADMIN_EMAIL;
const adminPassword = process.env.R7_ADMIN_PASSWORD;

test.describe('R7 integración real con backend Neon', () => {
  test.skip(!realApi, 'Requiere R7_REAL_API=1 y backend/Vite reales');

  test('cliente: registro, sesión, perfil, catálogo, carrito y checkout reales', async ({ page }) => {
    test.setTimeout(90_000);
    const suffix = Date.now().toString().slice(-8);
    const email = `r7-ui-${suffix}@example.test`;
    const phone = `7${suffix.slice(-7)}`;
    // Random per run: the account is created below, so it is not a stored credential.
    const password = `R7-${suffix}-Aa1!`;

    await page.goto('/registro');
    await page.getByLabel('Nombre').fill('Cliente R7 UI');
    await page.getByLabel('Apellido').fill('Integración');
    await page.getByLabel('Correo electrónico').fill(email);
    await page.getByLabel('Teléfono').fill(phone);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('input[name="confirmPassword"]').fill(password);
    await page.getByRole('button', { name: 'Registrarse' }).click();

    await expect(page).toHaveURL(/\/perfil$/);
    await expect(page.getByRole('heading', { name: 'MI PERFIL' })).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/\/perfil$/);
    await expect(page.getByRole('heading', { name: 'MI PERFIL' })).toBeVisible();

    await page.getByRole('button', { name: 'Editar información' }).click();
    await page.getByLabel('Nombre').fill('Cliente R7 UI Actualizado');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByText('Tus datos fueron actualizados.')).toBeVisible();

    await page.getByRole('button', { name: 'Cerrar sesión' }).last().click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('Email').fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/\/perfil$/);

    await page.goto('/productos/catalogo-alfa-mxgzzreq145');
    await expect(page.getByRole('heading', { name: /Catálogo Alfa/ })).toBeVisible();
    await page.getByRole('radio', { name: /Unidad/ }).click();
    await page.locator('button:visible').filter({ hasText: 'Agregar al carrito' }).first().click();
    await expect(page.getByText(/Unidad agregada al carrito/)).toBeVisible();

    await page.goto('/carrito');
    await expect(page.getByText(/Catálogo Alfa/)).toBeVisible();
    await page.getByRole('button', { name: 'Proceder al pago' }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByRole('heading', { name: 'CHECKOUT' })).toBeVisible();

    await page.getByText('Recojo en tienda', { exact: true }).first().click();
    await page.locator('input[name="idPuntoEntrega"]').first().check({ force: true });
    await page.getByRole('button', { name: 'Confirmar pedido' }).click();
    await expect(page).toHaveURL(/\/checkout\/confirmacion\/\d+$/);
    await expect(page.getByText('¡Pedido recibido!')).toBeVisible();
  });

  test('ADMIN: login, inventario, ajuste absoluto e historial reales', async ({ page }) => {
    test.setTimeout(90_000);
    test.skip(!adminEmail || !adminPassword, 'Requiere R7_ADMIN_EMAIL y R7_ADMIN_PASSWORD');
    await page.goto('/login');
    await page.getByLabel('Email').fill(adminEmail!);
    await page.locator('input[name="password"]').fill(adminPassword!);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);

    await page.goto('/admin/inventario');
    await expect(page.getByRole('heading', { name: 'Inventario físico' })).toBeVisible();
    const card = page.getByRole('article').first();
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: 'Ajustar', exact: true }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(/Nuevo stock físico/).fill('3');
    await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await card.getByRole('button', { name: 'Ver movimientos' }).click();
    await expect(page.getByText('Historial de movimientos', { exact: false })).toBeVisible();
    await expect(page.getByText('Cantidades expresadas en unidades físicas base.')).toBeVisible();
  });
});
