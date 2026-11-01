import { expect, test, type Page } from 'playwright/test';

const usuario = { id_usuario: 901, nombre: 'E2E', apellido: 'Pricing', email: 'pricing@example.test', telefono: '+59171234567', avatarUrl: null, rol: 'CLIENTE', estado: 'Activo', emailVerificado: true, telefonoVerificado: true };
const categoria = { idCategoria: 1, nombre: 'Pruebas', slug: 'pruebas', imagenUrl: null, subcategorias: [] };

const producto = {
  idProducto: 901,
  idAtributoPrincipal: null,
  atributoPrincipal: null,
  nombre: 'Producto E2E Pricing',
  slug: 'producto-e2e-pricing',
  descripcionCorta: 'Fixture aislada de pricing.',
  descripcion: null,
  destacado: false,
  imagenes: [],
  categoria,
  estado: 'Activo',
  rating: 5,
  precioDesde: '20.00',
  tieneVariacionPrecio: true,
  listaPrecios: [],
  variantes: [],
};

const item = (idDetalle: number, idVariante: number, nombre: string, cantidad: number, precio: string, subtotal: string) => ({
  idDetalle, idVariante, cantidad, stock: 15, sku: `E2E-${idVariante}`,
  producto: { idProducto: 901, nombre, slug: producto.slug, imagen: null },
  idListaPrecioEfectiva: idVariante === 3 ? 2 : 1,
  precioPorPresentacion: precio,
  subtotal,
});

const carrito = (verde = 2) => {
  const principalPrecio = verde === 2 ? '18.00' : '20.00';
  const principalUmbral = verde === 2 ? 5 : 1;
  const rojo = item(1, 1, 'Rojo', 3, principalPrecio, verde === 2 ? '54.00' : '60.00');
  const verdeItem = item(2, 2, 'Verde', verde, principalPrecio, verde === 2 ? '36.00' : '20.00');
  const turquesa = item(3, 3, 'Turquesa', 2, '25.00', '50.00');
  const items = [rojo, verdeItem, turquesa];
  return {
    idCarrito: 901,
    items,
    totalItems: 3,
    total: verde === 2 ? '140.00' : '130.00',
    gruposPrecio: [
      { idProducto: 901, idListaPrecioEfectiva: 1, cantidadTotalGrupo: 3 + verde, cantidadMinimaAplicada: principalUmbral, precioPorPresentacion: principalPrecio, subtotalGrupo: verde === 2 ? '90.00' : '80.00', idsVariantes: [1, 2], idsDetalles: [1, 2] },
      { idProducto: 901, idListaPrecioEfectiva: 2, cantidadTotalGrupo: 2, cantidadMinimaAplicada: 1, precioPorPresentacion: '25.00', subtotalGrupo: '50.00', idsVariantes: [3], idsDetalles: [3] },
    ],
  };
};

async function preparar(page: Page, onPedido?: (body: Record<string, unknown>) => void) {
  let verde = 2;
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { usuario } });
    if (path.endsWith('/productos') && request.method() === 'GET') return route.fulfill({ json: { items: [producto, { ...producto, idProducto: 902, nombre: 'Producto E2E Uniforme', slug: 'producto-e2e-uniforme', precioDesde: '20.00', tieneVariacionPrecio: false }], total: 2, page: 1, limit: 20, totalPages: 1 } });
    if (path.endsWith('/carrito/count')) return route.fulfill({ json: { items: 7 } });
    if (path.endsWith('/carrito') && request.method() === 'GET') return route.fulfill({ json: carrito(verde) });
    if (path.endsWith('/entrega/puntos')) return route.fulfill({ json: [{ idPuntoEntrega: 1, nombre: 'Punto E2E', descripcion: null, referencia: null, tipo: 'PUNTO_ENTREGA', orden: 1 }] });
    if (path.endsWith('/entrega/configuracion')) return route.fulfill({ json: { deliveryHabilitado: false, montoMinimoDelivery: '150.00', mensajeDelivery: null } });
    if (path.endsWith('/pedidos') && request.method() === 'POST') {
      onPedido?.(request.postDataJSON());
      return route.fulfill({ status: 201, json: { idPedido: 901, total: verde === 2 ? '140.00' : '130.00', estado: 'PENDIENTE' } });
    }
    if (path.endsWith('/carrito/items/2') && request.method() === 'PUT') {
      verde = request.postDataJSON().cantidad;
      return route.fulfill({ json: { idDetalle: 2, idVariante: 2, cantidad: verde } });
    }
    return route.fulfill({ status: 404, json: { error: 'Fixture E2E sin ruta' } });
  });
}

test('las cards muestran Desde solo cuando las variantes iniciales difieren', async ({ page }) => {
  await preparar(page);
  await page.goto('/catalogo');
  await expect(page.getByText('Desde Bs. 20.00')).toBeVisible();
  const uniforme = page.getByText('Producto E2E Uniforme').locator('xpath=ancestor::div[contains(@class, "group")][1]');
  await expect(uniforme.getByText('Bs. 20.00')).toBeVisible();
  await expect(uniforme.getByText('Desde Bs. 20.00')).toHaveCount(0);
});

test('el carrito explica el umbral compartido y lo recalcula para todas las líneas', async ({ page }) => {
  await preparar(page);
  await page.goto('/carrito');
  await expect(page.getByText('Precio por cantidad aplicado:')).toBeVisible();
  await expect(page.getByText(/5 presentaciones combinadas/)).toBeVisible();
  await expect(page.getByText('Bs. 18.00 por presentación')).toHaveCount(2);
  await expect(page.getByText('Bs. 25.00 por presentación')).toBeVisible();
  await expect(page.getByLabel('Carrito de compras (7 artículos)')).toBeVisible();

  await page.getByLabel('Disminuir cantidad').nth(1).click();
  await expect(page.getByText('Bs. 20.00 por presentación')).toHaveCount(2);
  await expect(page.getByText('Precio por cantidad aplicado:')).toHaveCount(0);
  await expect(page.getByText('Bs. 25.00 por presentación')).toBeVisible();
});

test('checkout conserva el precio aplicado por grupo en la confirmación', async ({ page }) => {
  let body: Record<string, unknown> | undefined;
  await preparar(page, (recibido) => { body = recibido; });
  await page.goto('/checkout');
  await expect(page.getByText('Rojo x3')).toBeVisible();
  await expect(page.getByText('Bs. 54.00')).toBeVisible();
  await expect(page.getByText('Verde x2')).toBeVisible();
  await expect(page.getByText('Bs. 36.00')).toBeVisible();
  await expect(page.getByText('Turquesa x2')).toBeVisible();
  await expect(page.getByText('Bs. 50.00')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await page.waitForURL('**/checkout/confirmacion');
  expect(body).toMatchObject({ nombreContacto: 'E2E Pricing', metodoEntrega: 'PUNTO_ENTREGA', idPuntoEntrega: 1 });
  await expect(page.getByText('Total:')).toBeVisible();
  await expect(page.getByText('Bs. 140.00')).toBeVisible();
});
