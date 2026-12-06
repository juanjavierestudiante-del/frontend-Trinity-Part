import type { Page, Route } from 'playwright/test';

export const API_ORIGIN = 'http://localhost:3000';
const ORIGIN_PERMITIDO = 'http://127.0.0.1:5175';

const CABECERAS_CORS = {
  'access-control-allow-origin': ORIGIN_PERMITIDO,
  'access-control-allow-credentials': 'true',
  'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
  'access-control-allow-headers': 'content-type,authorization',
};

type Manejador = (route: Route, ruta: string, metodo: string) => Promise<boolean> | boolean;

export async function interceptarApi(page: Page, manejador: Manejador): Promise<void> {
  await page.route(`${API_ORIGIN}/**`, async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CABECERAS_CORS });
      return;
    }
    const ruta = new URL(request.url()).pathname;
    const manejado = await manejador(route, ruta, request.method());
    if (!manejado) {
      await responder(route, { error: 'Fixture E2E sin ruta' }, 404);
    }
  });
}

export async function responder(
  route: Route,
  body: unknown,
  status = 200,
): Promise<void> {
  await route.fulfill({
    status,
    headers: { ...CABECERAS_CORS, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export interface UsuarioSesionE2E {
  id_usuario: number;
  nombre: string;
  apellido: string | null;
  email: string;
  telefono: string | null;
  avatarUrl: string | null;
  rol: string;
  estado: string;
  emailVerificado: boolean;
  telefonoVerificado: boolean;
}

export const usuarioCliente: UsuarioSesionE2E = {
  id_usuario: 901,
  nombre: 'Ana',
  apellido: 'Pérez',
  email: 'ana@example.test',
  telefono: '+59171234567',
  avatarUrl: null,
  rol: 'CLIENTE',
  estado: 'Activo',
  emailVerificado: true,
  telefonoVerificado: true,
};

export const manejarSesion = (
  route: Route,
  ruta: string,
  metodo: string,
  usuario: UsuarioSesionE2E = usuarioCliente,
): boolean => {
  if (ruta.endsWith('/auth/refresh') && metodo === 'POST') {
    void responder(route, { usuario, accessToken: 'e2e-access-token' });
    return true;
  }
  return false;
};

export interface LineaFixture {
  idDetalle?: number;
  cantidad: number;
  precioUnitario: string;
  totalLinea: string;
  stockActual?: number;
  disponible?: boolean;
  stockSuficiente?: boolean;
  motivo?: string | null;
}

export const lineaCarrito = ({
  idDetalle = 1,
  cantidad,
  precioUnitario,
  totalLinea,
  stockActual = 24,
  disponible = true,
  stockSuficiente = true,
  motivo = null,
}: LineaFixture) => ({
  idDetalle,
  cantidad,
  precioUnitario,
  totalLinea,
  stockActual,
  disponible,
  stockSuficiente,
  motivo,
  producto: {
    idProducto: 1,
    nombre: 'Producto de prueba',
    slug: 'producto-de-prueba',
    imagenPrincipal: null,
  },
  variante: {
    idVariante: 1,
    sku: 'SKU-1',
    color: { idValor: 1, valor: 'Azul', visualValue: '#0057FF' },
  },
  presentacion: {
    idPresentacion: 17,
    nombre: 'Caja x 12',
    unidadesReferencia: 12,
    salto: 12,
    minimo: 12,
  },
});

export const carritoCon = (linea: ReturnType<typeof lineaCarrito>, total = '120.00') => ({
  idCarrito: 1,
  fechaCreacion: '2026-12-05T10:00:00.000Z',
  items: [linea],
  total,
  lineas: 1,
  unidades: linea.cantidad,
});

export const carritoVacio = () => ({
  idCarrito: 1,
  fechaCreacion: '2026-12-05T10:00:00.000Z',
  items: [],
  total: '0.00',
  lineas: 0,
  unidades: 0,
});

export const pedidoDetalle = (idPedido = 42) => ({
  idPedido,
  idUsuario: usuarioCliente.id_usuario,
  estado: 'PENDIENTE',
  total: '120.00',
  metodoEntrega: 'PUNTO_ENTREGA',
  fechaCreacion: '2026-12-05T10:05:00.000Z',
  fechaActualizacion: '2026-12-05T10:05:00.000Z',
  nombreContacto: 'Ana Pérez',
  telefonoContacto: '+59171234567',
  direccionEntrega: null,
  puntoEntregaNombre: 'Plaza Bolivia',
  puntoEntregaReferencia: 'Referencia',
  deliveryZona: null,
  deliveryDireccion: null,
  deliveryReferencia: null,
  notas: null,
  idUsuarioConfirmo: null,
  fechaConfirmacion: null,
  fechaEntrega: null,
  fechaCancelacion: null,
  motivoCancelacion: null,
  items: [
    {
      idDetalle: 1,
      idVariante: 1,
      idPresentacion: 17,
      idListaPrecio: 1,
      cantidad: 12,
      precioUnitario: '10.00',
      totalLinea: '120.00',
      saltoUsado: 12,
      minimoUsado: 12,
      presentacionNombre: 'Caja x 12',
      nombreProductoSnapshot: 'Producto de prueba',
      skuSnapshot: 'SKU-1',
      nombreAtributoPrincipalSnapshot: 'Color',
      valorAtributoPrincipalSnapshot: 'Azul',
    },
  ],
});
