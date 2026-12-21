import { expect, test, type Page } from 'playwright/test';
import {
  interceptarApi,
  manejarSesion,
  responder,
  usuarioCliente,
  type UsuarioSesionE2E,
} from './support/api';

const admin: UsuarioSesionE2E = {
  ...usuarioCliente,
  id_usuario: 1,
  nombre: 'Admin',
  apellido: null,
  email: 'admin@example.test',
  rol: 'ADMIN',
};

const atributoColor = {
  idAtributo: 1,
  nombre: 'Color',
  tipo: 'TEXTO',
  unidad: null,
  tipoVisualizacion: 'color',
  estado: 'Activo',
};

const TEXTO_LABEL = 'rgb(229, 231, 235)';
const FONDO_INPUT = 'rgb(55, 65, 81)';
const TEXTO_INPUT = 'rgb(255, 255, 255)';
const FONDO_MODAL = 'rgb(17, 24, 39)';

async function esperarModalOscuro(dialogo: ReturnType<Page['getByRole']>): Promise<void> {
  await expect(dialogo).toHaveCSS('background-image', 'none');
  await expect(dialogo).toHaveCSS('background-color', FONDO_MODAL);
}

async function prepararAdmin(page: Page) {
  const patchValores: Array<{ idValor: number; body: Record<string, unknown> }> = [];
  let valores = [
    {
      idValor: 7,
      idAtributo: 1,
      valor: 'Celeste',
      visualValue: null as string | null,
      estado: 'Activo',
    },
  ];

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;
    if (ruta === '/admin/atributos' && metodo === 'GET') {
      await responder(route, {
        data: [atributoColor],
        meta: { page: 1, limit: 20, total: 1 },
      });
      return true;
    }
    if (ruta === '/admin/atributos/1/valores' && metodo === 'GET') {
      await responder(route, {
        data: valores,
        meta: { page: 1, limit: 20, total: valores.length },
      });
      return true;
    }
    if (ruta === '/admin/atributos/1/valores/7' && metodo === 'PATCH') {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      patchValores.push({ idValor: 7, body });
      valores = [{ ...valores[0], ...body }];
      await responder(route, { data: valores[0] });
      return true;
    }
    return false;
  });

  return { patchValores };
}

async function abrirEditarValor(page: Page) {
  await page.goto('/admin/atributos');
  await expect(page.getByRole('heading', { name: 'Atributos', level: 1 })).toBeVisible();
  const filaColor = page.locator('tbody tr').filter({ hasText: 'Color' });
  await filaColor.getByRole('button', { name: 'Ver valores' }).click();
  const itemCeleste = page.locator('li').filter({ hasText: 'Celeste' });
  await expect(itemCeleste).toBeVisible();
  await itemCeleste.getByRole('button', { name: 'Editar' }).click();
  const dialogo = page.getByRole('dialog', { name: /Editar valor #7 · Color/ });
  await expect(dialogo).toBeVisible();
  await esperarModalOscuro(dialogo);
  return dialogo;
}

test('el modal de editar atributo usa tonos oscuros legibles y sin degradado', async ({
  page,
}) => {
  await prepararAdmin(page);
  await page.goto('/admin/atributos');
  await expect(page.getByRole('heading', { name: 'Atributos', level: 1 })).toBeVisible();

  const filaColor = page.locator('tbody tr').filter({ hasText: 'Color' });
  await filaColor.getByRole('button', { name: 'Editar' }).click();
  const dialogo = page.getByRole('dialog', { name: /Editar atributo #1/ });
  await expect(dialogo).toBeVisible();
  await esperarModalOscuro(dialogo);

  for (const campo of ['nombre-atributo', 'tipo-atributo', 'visual-atributo']) {
    await expect(dialogo.locator(`label[for="${campo}"]`)).toHaveCSS('color', TEXTO_LABEL);
  }
  await expect(dialogo.locator('#nombre-atributo')).toHaveCSS('background-color', FONDO_INPUT);
  await expect(dialogo.locator('#nombre-atributo')).toHaveCSS('color', TEXTO_INPUT);
  await expect(dialogo.locator('#tipo-atributo')).toHaveCSS('background-color', FONDO_INPUT);
  await expect(dialogo.locator('#tipo-atributo')).toHaveCSS('color', TEXTO_INPUT);
  await expect(dialogo.locator('#visual-atributo')).toHaveCSS('background-color', FONDO_INPUT);
  await expect(dialogo.locator('#visual-atributo')).toHaveCSS('color', TEXTO_INPUT);
  const cancelar = dialogo.getByRole('button', { name: 'Cancelar' });
  await expect(cancelar).toHaveCSS('color', TEXTO_INPUT);
  await expect(cancelar).toHaveCSS('background-color', 'rgb(107, 114, 128)');
});

test('el ADMIN puede leer y editar el color de Celeste desde el modal de valor', async ({ page }) => {
  const { patchValores } = await prepararAdmin(page);
  const dialogo = await abrirEditarValor(page);

  await expect(dialogo.locator('label[for="valor-atributo"]')).toHaveCSS('color', TEXTO_LABEL);
  await expect(dialogo.locator('label[for="valor-neutro"]')).toHaveCSS('color', TEXTO_LABEL);
  const inputValor = dialogo.locator('#valor-atributo');
  await expect(inputValor).toHaveValue('Celeste');
  await expect(inputValor).toHaveCSS('background-color', FONDO_INPUT);
  await expect(inputValor).toHaveCSS('color', TEXTO_INPUT);

  const checkboxNeutro = dialogo.getByLabel('Sin color (neutro)');
  await expect(checkboxNeutro).toBeChecked();
  await checkboxNeutro.uncheck();

  await expect(dialogo.locator('label[for="color-valor"]')).toHaveCSS('color', TEXTO_LABEL);
  const inputColor = dialogo.locator('#color-valor');
  await expect(inputColor).toBeVisible();
  await expect(inputColor).toHaveCSS('background-color', FONDO_INPUT);
  await expect(inputColor).toHaveCSS('color', TEXTO_INPUT);
  await inputColor.fill('#00BFFF');
  await dialogo.getByRole('button', { name: 'Guardar' }).click();

  await expect(dialogo).toHaveCount(0);
  expect(patchValores).toEqual([
    { idValor: 7, body: { valor: 'Celeste', visualValue: '#00BFFF' } },
  ]);
  await expect(page.getByText('Valor actualizado.')).toBeVisible();
});

test('el ADMIN puede elegir un color de la paleta en el modal de valor', async ({ page }) => {
  const { patchValores } = await prepararAdmin(page);
  const dialogo = await abrirEditarValor(page);

  await dialogo.getByLabel('Sin color (neutro)').uncheck();
  await expect(dialogo.getByRole('group', { name: 'Paleta de colores' })).toBeVisible();
  await expect(dialogo.getByLabel('Elegir un color personalizado')).toBeAttached();

  const botonRojo = dialogo.getByRole('button', { name: 'Rojo #EF4444' });
  await expect(botonRojo).toHaveAttribute('aria-pressed', 'false');
  await botonRojo.click();
  await expect(botonRojo).toHaveAttribute('aria-pressed', 'true');
  await expect(dialogo.locator('#color-valor')).toHaveValue('#EF4444');

  await dialogo.getByRole('button', { name: 'Guardar' }).click();

  await expect(dialogo).toHaveCount(0);
  expect(patchValores).toEqual([
    { idValor: 7, body: { valor: 'Celeste', visualValue: '#EF4444' } },
  ]);
});

test('el modal de valor sigue legible con el sistema en modo oscuro', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await prepararAdmin(page);
  const dialogo = await abrirEditarValor(page);

  await expect(dialogo.locator('label[for="valor-atributo"]')).toHaveCSS('color', TEXTO_LABEL);
  await expect(dialogo.locator('label[for="valor-neutro"]')).toHaveCSS('color', TEXTO_LABEL);
  await expect(dialogo.locator('#valor-atributo')).toHaveCSS('background-color', FONDO_INPUT);
  await expect(dialogo.locator('#valor-atributo')).toHaveCSS('color', TEXTO_INPUT);

  await dialogo.getByLabel('Sin color (neutro)').uncheck();
  await expect(dialogo.locator('label[for="color-valor"]')).toHaveCSS('color', TEXTO_LABEL);
  await expect(dialogo.locator('#color-valor')).toHaveCSS('background-color', FONDO_INPUT);
  await expect(dialogo.locator('#color-valor')).toHaveCSS('color', TEXTO_INPUT);
});
