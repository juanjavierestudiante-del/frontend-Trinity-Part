import adminApi from '../axios.admin';

export type EstadoGenerico = 'Activo' | 'Inactivo';
export type TipoPuntoEntrega = 'PUNTO_ENTREGA' | 'RECOJO_TIENDA';

export interface PuntoEntregaAdmin {
  idPuntoEntrega: number;
  nombre: string;
  descripcion: string | null;
  referencia: string | null;
  estado: EstadoGenerico;
  orden: number;
  tipo: TipoPuntoEntrega;
}

export interface PaginacionMeta {
  page: number;
  limit: number;
  total: number;
}

export interface ConfiguracionEntregaAdmin {
  id: number;
  deliveryHabilitado: boolean;
  montoMinimoDelivery: string;
  mensajeDelivery: string | null;
}

export interface PuntoEntregaPayload {
  nombre: string;
  descripcion?: string | null;
  referencia?: string | null;
  orden?: number;
  tipo: TipoPuntoEntrega;
}

export type PuntoEntregaUpdatePayload = Partial<PuntoEntregaPayload>;

export interface ConfiguracionEntregaPayload {
  deliveryHabilitado?: boolean;
  montoMinimoDelivery?: number;
  mensajeDelivery?: string | null;
}

export interface FiltrosPuntosAdmin {
  page?: number;
  limit?: number;
  estado?: EstadoGenerico;
  tipo?: TipoPuntoEntrega;
}

export const listarPuntosEntrega = async (
  filtros: FiltrosPuntosAdmin = {},
): Promise<{ data: PuntoEntregaAdmin[]; meta: PaginacionMeta }> => {
  const params: Record<string, string | number> = {
    page: filtros.page ?? 1,
    limit: filtros.limit ?? 20,
  };
  if (filtros.estado) params.estado = filtros.estado;
  if (filtros.tipo) params.tipo = filtros.tipo;
  const { data } = await adminApi.get('/admin/puntos-entrega', { params });
  return data;
};

export const crearPuntoEntrega = async (body: PuntoEntregaPayload): Promise<PuntoEntregaAdmin> => {
  const { data } = await adminApi.post('/admin/puntos-entrega', body);
  return data.data;
};

export const actualizarPuntoEntrega = async (
  idPuntoEntrega: number,
  body: PuntoEntregaUpdatePayload,
): Promise<PuntoEntregaAdmin> => {
  const { data } = await adminApi.patch(`/admin/puntos-entrega/${idPuntoEntrega}`, body);
  return data.data;
};

export const cambiarEstadoPuntoEntrega = async (
  idPuntoEntrega: number,
  estado: EstadoGenerico,
): Promise<PuntoEntregaAdmin> => {
  const { data } = await adminApi.patch(`/admin/puntos-entrega/${idPuntoEntrega}/estado`, {
    estado,
  });
  return data.data;
};

export const obtenerConfiguracionEntrega = async (): Promise<ConfiguracionEntregaAdmin> => {
  const { data } = await adminApi.get('/admin/configuracion-entrega');
  return data.data;
};

export const actualizarConfiguracionEntrega = async (
  body: ConfiguracionEntregaPayload,
): Promise<ConfiguracionEntregaAdmin> => {
  const { data } = await adminApi.patch('/admin/configuracion-entrega', body);
  return data.data;
};
