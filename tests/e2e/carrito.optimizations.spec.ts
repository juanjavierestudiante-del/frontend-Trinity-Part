import { expect, test } from 'playwright/test';
import {
  carritoCon,
  carritoVacio,
  interceptarApi,
  lineaCarrito,
  manejarSesion,
  responder,
} from './support/api';

const contador = (unidades: number) => ({ count: unidades > 0 ? 1 : 0, unidades });

const escenario = async (
  page: Parameters<typeof interceptarApi>[0],
  opciones: {
    cantidadInicial?: number;
    linea?: ReturnType<typeof lineaCarrito>;
    onPatch?: (cantidad: number) => number | null;
    onDelete?: 'linea' | 'carrito';
  } = {},
) => {
  const estado = {
    cantidad: opciones.cantidadInicial ?? 12,
    vaciado: false,
  };
  const peticiones: string[] = [];
  const linea = opciones.linea;

  const carritoActual = () => {
    if (estado.vaciado) return carritoVacio();
    const cantidad = estado.cantidad;
    const total = linea ? linea.totalLinea : cantidad === 12 ? '120.00' : '240.00';
    return carritoCon(
      linea ?? lineaCarrito({ cantidad, precioUnitario: '10.00', totalLinea: total }),
      total,
    );
  };

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo)) return true;

    if (ruta.endsWith('/carrito/count')) {
      await responder(route, estado.vaciado ? contador(0) : contador(estado.cantidad));
      return true;
    }

    if (ruta.endsWith('/carrito') && metodo === 'GET') {
      await responder(route, carritoActual());
      return true;
    }

    if (ruta.endsWith('/carrito') && metodo === 'DELETE' && opciones.onDelete === 'carrito') {
      estado.vaciado = true;
      await responder(route, carritoVacio());
      return true;
    }

    if (ruta.endsWith('/carrito/items/1') && metodo === 'DELETE' && opciones.onDelete === 'linea') {
      estado.vaciado = true;
      await responder(route, carritoVacio());
      return true;
    }

    if (ruta.endsWith('/carrito/items/1') && metodo === 'PATCH') {
      peticiones.push(`${metodo} ${ruta}`);
      const { cantidad } = route.request().postDataJSON();
      if (opciones.onPatch) {
        const resultado = opciones.onPatch(cantidad);
        if (resultado === null) {
          await responder(route, { statusCode: 500 }, 500);
          return true;
        }
        estado.cantidad = resultado;
      } else {
        estado.cantidad = cantidad;
      }
      await responder(route, carritoActual());
      return true;
    }

    return false;
  });

  return { peticiones, estado };
};

test('muestra el carrito del servidor sin recalcular precios ni totales', async ({ page }) => {
  await escenario(page, {
    linea: lineaCarrito({ cantidad: 12, precioUnitario: '9.99', totalLinea: '119.90' }),
  });

  await page.goto('/carrito');
  await expect(page.getByText('Azul · Caja x 12')).toBeVisible();
  await expect(page.getByText('Bs. 9.99 por presentación')).toBeVisible();
  await expect(page.getByText('Bs. 119.90', { exact: true }).first()).toBeVisible();
  await expect(page.getByLabel('Carrito de compras (12 unidades)')).toBeVisible();
});

test('suma por salto, envía PATCH absoluto y deshabilita en el máximo', async ({ page }) => {
  const { peticiones } = await escenario(page, { cantidadInicial: 12 });

  await page.goto('/carrito');
  const sumar = page.getByRole('button', { name: 'Aumentar cantidad de Producto de prueba' });
  const restar = page.getByRole('button', { name: 'Disminuir cantidad de Producto de prueba' });
  await expect(restar).toBeDisabled();
  await sumar.click();

  await expect(page.getByLabel('Carrito de compras (24 unidades)')).toBeVisible();
  await expect(sumar).toBeDisabled();
  await expect(restar).toBeEnabled();
  expect(peticiones).toEqual(['PATCH /carrito/items/1']);
});

test('resta por salto y deshabilita en el mínimo', async ({ page }) => {
  await escenario(page, { cantidadInicial: 24 });

  await page.goto('/carrito');
  const restar = page.getByRole('button', { name: 'Disminuir cantidad de Producto de prueba' });
  await restar.click();
  await expect(page.getByLabel('Carrito de compras (12 unidades)')).toBeVisible();
  await expect(restar).toBeDisabled();
});

test('un error al actualizar conserva la verdad del servidor y muestra feedback', async ({ page }) => {
  await escenario(page, { cantidadInicial: 12, onPatch: () => null });

  await page.goto('/carrito');
  await page.getByRole('button', { name: 'Aumentar cantidad de Producto de prueba' }).click();
  await expect(page.getByText('No se pudo actualizar la cantidad')).toBeVisible();
  await expect(page.getByLabel('Carrito de compras (12 unidades)')).toBeVisible();
  await expect(page.getByText('Bs. 120.00', { exact: true }).first()).toBeVisible();
});

test('elimina solo con la papelera y deja el carrito vacío', async ({ page }) => {
  await escenario(page, { onDelete: 'linea' });

  await page.goto('/carrito');
  await page.getByRole('button', { name: 'Eliminar Producto de prueba' }).click();
  await expect(page.getByText('Tu carrito está vacío')).toBeVisible();
  await expect(page.getByLabel('Carrito de compras (0 unidades)')).toBeVisible();
});

test('vaciar el carrito exige confirmación', async ({ page }) => {
  await escenario(page, { onDelete: 'carrito' });

  await page.goto('/carrito');
  await page.getByRole('button', { name: 'Vaciar carrito' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'Sí, vaciar' }).click();
  await expect(page.getByText('Tu carrito está vacío')).toBeVisible();
  await expect(page.getByLabel('Carrito de compras (0 unidades)')).toBeVisible();
});

test('un 404 al actualizar resincroniza carrito y contador', async ({ page }) => {
  let lecturas = 0;
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo)) return true;
    if (ruta.endsWith('/carrito/count')) {
      await responder(route, contador(12));
      return true;
    }
    if (ruta.endsWith('/carrito') && metodo === 'GET') {
      lecturas += 1;
      await responder(
        route,
        carritoCon(
          lineaCarrito({ cantidad: 12, precioUnitario: '10.00', totalLinea: '120.00' }),
        ),
      );
      return true;
    }
    if (ruta.endsWith('/carrito/items/1') && metodo === 'PATCH') {
      await responder(route, { statusCode: 404, message: 'Detalle no encontrado' }, 404);
      return true;
    }
    return false;
  });

  await page.goto('/carrito');
  await expect(page.getByText('Bs. 120.00', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Aumentar cantidad de Producto de prueba' }).click();
  await expect.poll(() => lecturas).toBeGreaterThan(1);
  await expect(page.getByLabel('Carrito de compras (12 unidades)')).toBeVisible();
});

test('una línea no disponible bloquea el checkout', async ({ page }) => {
  await escenario(page, {
    linea: lineaCarrito({
      cantidad: 12,
      precioUnitario: '10.00',
      totalLinea: '120.00',
      disponible: false,
      motivo: 'No disponible para este color: Caja x 12.',
    }),
  });

  await page.goto('/carrito');
  await expect(page.getByText('No disponible para este color: Caja x 12.')).toBeVisible();
  await expect(
    page
      .getByText(
        'Hay líneas no disponibles o sin stock. Ajusta o elimina esas líneas para continuar.',
      )
      .first(),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Proceder al pago' })).toBeDisabled();
});
