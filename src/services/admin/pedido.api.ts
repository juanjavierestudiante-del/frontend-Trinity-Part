import adminApi from '../axios.admin';

export type EstadoPedido = 'PENDIENTE' | 'CONFIRMADO' | 'ENTREGADO' | 'CANCELADO';
export type MetodoEntregaPedido =
  | 'PUNTO_ENTREGA'
  | 'RECOJO_TIENDA'
  | 'DELIVERY';

export interface ValorAtributoPedido {
  idValor: number;
  idAtributo: number;
  valor: string;
}

export interface PedidoDetalleAdmin {
  idDetalle: number;
  idVariante: number;
  idPresentacion?: number;
  idListaPrecio?: number;
  cantidad: number;
  precioUnitario: string | number;
  precioComercial?: string | number | null;
  unidadesReferencia?: number | null;
  totalLinea?: string | number;
  saltoUsado?: number;
  minimoUsado?: number;
  presentacionNombre?: string | null;
  nombreProductoSnapshot?: string | null;
  skuSnapshot?: string | null;
  nombreAtributoPrincipalSnapshot?: string | null;
  valorAtributoPrincipalSnapshot?: string | null;
  variante?: {
    sku?: string;
    producto?: {
      idProducto?: number;
      nombre?: string;
      idAtributoPrincipal?: number | null;
    };
    varianteAtributo?: { valorAtributo?: ValorAtributoPedido }[];
  };
}

export interface PedidoAdminResumen {
  idPedido: number;
  estado: EstadoPedido;
  total: string;
  fechaCreacion: string;
  idUsuario: number;
  nombreContacto: string;
  metodoEntrega?: MetodoEntregaPedido | null;
  items: PedidoDetalleAdmin[];
}

export interface PedidoAdminDetalle {
  idPedido: number;
  idUsuario: number;
  estado: EstadoPedido;
  total: string;
  fechaCreacion: string;
  nombreContacto: string;
  telefonoContacto: string;
  direccionEntrega?: string | null;
  metodoEntrega?: MetodoEntregaPedido | null;
  puntoEntregaNombre?: string | null;
  puntoEntregaReferencia?: string | null;
  deliveryZona?: string | null;
  deliveryDireccion?: string | null;
  deliveryReferencia?: string | null;
  notas?: string | null;
  idUsuarioConfirmo?: number | null;
  fechaConfirmacion?: string | null;
  fechaEntrega?: string | null;
  fechaCancelacion?: string | null;
  motivoCancelacion?: string | null;
  items: PedidoDetalleAdmin[];
}

export interface PedidosAdminPaginados {
  data: PedidoAdminResumen[];
  meta: { page: number; limit: number; total: number };
}

export const getPedidosAdmin = async (
  page = 1,
  limit = 20,
  estado?: EstadoPedido,
): Promise<PedidosAdminPaginados> => {
  const { data } = await adminApi.get('/pedidos', {
    params: { page, limit, ...(estado ? { estado } : {}) },
  });
  return data;
};

export const getPedidoAdmin = async (idPedido: number): Promise<PedidoAdminDetalle> => {
  const { data } = await adminApi.get(`/pedidos/${idPedido}`);
  return data;
};

export const confirmarPedido = async (idPedido: number): Promise<PedidoAdminDetalle> => {
  const { data } = await adminApi.patch(`/pedidos/${idPedido}/confirmar`);
  return data;
};

export const entregarPedido = async (idPedido: number): Promise<PedidoAdminDetalle> => {
  const { data } = await adminApi.patch(`/pedidos/${idPedido}/entregar`);
  return data;
};

export const cancelarPedido = async (
  idPedido: number,
  motivo?: string,
): Promise<PedidoAdminDetalle> => {
  const cuerpo = motivo && motivo.trim() ? { motivo: motivo.trim() } : {};
  const { data } = await adminApi.patch(`/pedidos/${idPedido}/cancelar`, cuerpo);
  return data;
};
