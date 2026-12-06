import { expect, test, type Page } from 'playwright/test';
import { interceptarApi, responder } from './support/api';

const categoria = {
  idCategoria: 1,
  nombre: 'Globos',
  slug: 'globos',
  imagenUrl: null,
  subcategorias: [],
};

const producto = (id: number) => ({
  idProducto: id,
  slug: `producto-prueba-${id}`,
  nombre: `Producto de prueba ${id}`,
  descripcionCorta: `Descripción del producto ${id}.`,
  destacado: true,
  rating: 5,
  categoria,
  imagenes: [],
  presentaciones: [
    { idPresentacion: 1, nombre: 'Unidad', unidadesReferencia: 1, salto: 1, minimo: 1, principal: true, orden: 1 },
  ],
  precioUnitarioDesde: '12.00',
});

async function mockHome(page: Page) {
  const productos = Array.from({ length: 6 }, (_, indice) => producto(indice + 1));

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (ruta.endsWith('/auth/refresh') && metodo === 'POST') {
      await responder(route, { statusCode: 401, message: 'Sin sesión' }, 401);
      return true;
    }
    if (ruta.endsWith('/carrito/count') && metodo === 'GET') {
      await responder(route, { count: 0, unidades: 0 });
      return true;
    }
    if (ruta.endsWith('/categorias') && metodo === 'GET') {
      await responder(route, { data: [categoria] });
      return true;
    }
    if (ruta.endsWith('/productos') && metodo === 'GET') {
      await responder(route, {
        data: productos,
        meta: { page: 1, limit: 50, total: productos.length },
      });
      return true;
    }
    return false;
  });
}

test('Navbar público se oculta sólo en móvil y reaparece al subir, abrir el menú o navegar', async ({ page }) => {
  await mockHome(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'PRODUCTOS DESTACADOS' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Producto de prueba 1', level: 3 })).toBeVisible();

  const nav = page.locator('nav').filter({ has: page.locator('img[alt="Trinity Party & Events"]') });
  for (const width of [320, 375, 414, 767, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const navHeight = await nav.evaluate((element) => element.getBoundingClientRect().height);
    const expectedHeight = width < 768 ? 73 : 86;
    expect(navHeight).toBeGreaterThan(expectedHeight - 1);
    expect(navHeight).toBeLessThan(expectedHeight + 1);
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

  const menu = page.getByRole('button', { name: 'Abrir menú' });
  const closeMenu = page.getByRole('button', { name: 'Cerrar menú' });
  await expect(nav).toHaveClass(/translate-y-0/);

  await page.evaluate(() => window.scrollTo(0, 160));
  await expect.poll(() => nav.getByRole("img", { name: "Trinity Party & Events" }).evaluate((image) => image.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
  await expect(nav).toHaveClass(/-translate-y-\[calc\(100%\+3rem\)\]/);

  await page.evaluate(() => window.scrollTo(0, 80));
  await expect(nav).toHaveClass(/translate-y-0/);

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(nav).toHaveClass(/translate-y-0/);

  await menu.click();
  await expect(closeMenu).toHaveAttribute('aria-expanded', 'true');
  await page.evaluate(() => window.scrollTo(0, 180));
  await expect(nav).toHaveClass(/translate-y-0/);
  await closeMenu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  await page.evaluate(() => window.scrollTo(0, 220));
  await expect(nav).toHaveClass(/-translate-y-\[calc\(100%\+3rem\)\]/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await menu.click();
  await page.locator('#menu-movil').getByRole('link', { name: 'Tienda', exact: true }).click();
  await expect(page).toHaveURL(/\/catalogo/);
  await expect(nav).toHaveClass(/translate-y-0/);

  await page.keyboard.press('Tab');
  await page.getByRole('link', { name: 'Trinity Party & Events' }).focus();
  await page.evaluate(() => window.scrollTo(0, 240));
  await expect(nav).toHaveClass(/translate-y-0/);

  await page.setViewportSize({ width: 1366, height: 768 });
  await page.evaluate(() => window.scrollTo(0, 480));
  await expect(nav).not.toHaveClass(/-translate-y-\[calc\(100%\+3rem\)\]/);

  await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
});
