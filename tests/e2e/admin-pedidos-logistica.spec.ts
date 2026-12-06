import { expect, test, type Page } from 'playwright/test';
import { interceptarApi, manejarSesion, responder } from './support/api';

const admin = {
  id_usuario: 1,
  nombre: 'Administradora',
  apellido: null,
  email: 'admin@example.test',
  telefono: '+59170000000',
  avatarUrl: null,
  rol: 'ADMIN',
  estado: 'Activo',
  emailVerificado: true,
  telefonoVerificado: false,
};

const pedidos = [
  {
    idPedido: 1,
    idUsuario: 501,
    estado: 'PENDIENTE',
    total: '120',
    fechaCreacion: '2026-09-18T12:00:00.000Z',
    nombreContacto: 'Cliente Punto',
    telefonoContacto: '+59171234567',
    metodoEntrega: 'PUNTO_ENTREGA',
    puntoEntregaNombre: 'Plaza Bolivia',
    puntoEntregaReferencia: 'Frente a la fuente',
    deliveryZona: null,
    deliveryDireccion: null,
    deliveryReferencia: null,
    direccionEntrega: null,
    items: [],
  },
  {
    idPedido: 2,
    idUsuario: 502,
    estado: 'PENDIENTE',
    total: '160',
    fechaCreacion: '2026-09-18T12:00:00.000Z',
    nombreContacto: 'Cliente Recojo',
    telefonoContacto: '+59172345678',
    metodoEntrega: 'RECOJO_TIENDA',
    puntoEntregaNombre: 'Recojo en tienda',
    puntoEntregaReferencia: null,
    deliveryZona: null,
    deliveryDireccion: null,
    deliveryReferencia: null,
    direccionEntrega: null,
    items: [],
  },
  {
    idPedido: 3,
    idUsuario: 503,
    estado: 'PENDIENTE',
    total: '200',
    fechaCreacion: '2026-09-18T12:00:00.000Z',
    nombreContacto: 'Cliente Delivery',
    telefonoContacto: '+59173456789',
    metodoEntrega: 'DELIVERY',
    puntoEntregaNombre: null,
    puntoEntregaReferencia: null,
    deliveryZona: 'Sopocachi',
    deliveryDireccion: 'Av. 6 de Agosto 100',
    deliveryReferencia: 'Puerta azul',
    direccionEntrega: null,
    items: [],
  },
  {
    idPedido: 4,
    idUsuario: 504,
    estado: 'PENDIENTE',
    total: '80',
    fechaCreacion: '2026-09-18T12:00:00.000Z',
    nombreContacto: 'Cliente Histórico',
    telefonoContacto: '+59174567890',
    metodoEntrega: null,
    puntoEntregaNombre: null,
    puntoEntregaReferencia: null,
    deliveryZona: null,
    deliveryDireccion: null,
    deliveryReferencia: null,
    direccionEntrega: 'Dirección histórica',
    items: [],
  },
  {
    idPedido: 5,
    idUsuario: 505,
    estado: 'PENDIENTE',
    total: '80',
    fechaCreacion: '2026-09-18T12:00:00.000Z',
    nombreContacto: 'Cliente Histórico sin dirección',
    telefonoContacto: '+59175678901',
    metodoEntrega: null,
    puntoEntregaNombre: null,
    puntoEntregaReferencia: null,
    deliveryZona: null,
    deliveryDireccion: null,
    deliveryReferencia: null,
    direccionEntrega: null,
    items: [],
  },
];

async function prepararPedidosAdmin(page: Page) {
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;

    if (ruta === '/pedidos' && metodo === 'GET') {
      await responder(route, { data: pedidos, meta: { page: 1, limit: 20, total: pedidos.length } });
      return true;
    }

    const coincidencia = /^\/pedidos\/(\d+)$/.exec(ruta);
    if (coincidencia && metodo === 'GET') {
      const pedido = pedidos.find((item) => item.idPedido === Number(coincidencia[1]));
      if (!pedido) {
        await responder(route, { statusCode: 404, message: 'Pedido no encontrado' }, 404);
        return true;
      }
      await responder(route, {
        ...pedido,
        fechaActualizacion: pedido.fechaCreacion,
        notas: null,
        idUsuarioConfirmo: null,
        fechaConfirmacion: null,
        fechaEntrega: null,
        fechaCancelacion: null,
        motivoCancelacion: null,
      });
      return true;
    }

    return false;
  });

  await page.goto('/admin/pedidos');
  await expect(page).toHaveURL(/\/admin\/pedidos$/);
  await expect(page.getByText('Cliente Punto')).toBeVisible();
}

async function abrirDetalle(page: Page, idPedido: number) {
  const fila = page.locator('tr').filter({ hasText: `#${idPedido}` });
  await fila.getByTitle('Ver detalle').click();
}

test('muestra snapshots de punto, recojo y delivery sin inferir pedidos históricos', async ({ page }) => {
  await prepararPedidosAdmin(page);

  await expect(page.getByText('Punto de entrega', { exact: true })).toBeVisible();
  await expect(page.getByText('Recojo en tienda', { exact: true })).toBeVisible();
  await expect(page.getByText('Delivery', { exact: true })).toBeVisible();
  await expect(page.getByText('Anterior', { exact: true })).toHaveCount(2);

  await abrirDetalle(page, 1);
  await expect(page.getByText('Plaza Bolivia')).toBeVisible();
  await expect(page.getByText('Frente a la fuente')).toBeVisible();

  await abrirDetalle(page, 2);
  await expect(page.getByText('Punto: Recojo en tienda')).toBeVisible();

  await abrirDetalle(page, 3);
  await expect(page.getByText('Zona: Sopocachi')).toBeVisible();
  await expect(page.getByText('Dirección: Av. 6 de Agosto 100')).toBeVisible();
  await expect(page.getByText('Referencia: Puerta azul')).toBeVisible();
  await expect(page.getByText('Teléfono: +59173456789')).toBeVisible();

  await abrirDetalle(page, 4);
  await expect(page.getByText('Entrega anterior / método no registrado')).toBeVisible();
  await expect(page.getByText('Dirección registrada anteriormente: Dirección histórica')).toBeVisible();

  await abrirDetalle(page, 5);
  await expect(page.getByText('Entrega anterior / método no registrado')).toHaveCount(2);
  await expect(page.getByText('Retiro en tienda', { exact: true })).toHaveCount(0);
});

test('mantiene el detalle logístico usable sin desborde en los tamaños objetivo', async ({ page }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1366, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    await prepararPedidosAdmin(page);
    await abrirDetalle(page, 3);

    await expect(page.getByText('Dirección: Av. 6 de Agosto 100')).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
  }
});
