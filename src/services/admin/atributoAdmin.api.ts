import adminApi from '../axios.admin';

export type TipoAtributo = 'TEXTO' | 'NUMERO' | 'BOOLEANO';
export type TipoVisualizacionAtributo = 'text' | 'color' | 'image';
export type EstadoGenerico = 'Activo' | 'Inactivo';

export interface AtributoAdmin {
  idAtributo: number;
  nombre: string;
  tipo: TipoAtributo;
  unidad: string | null;
  tipoVisualizacion: TipoVisualizacionAtributo;
  estado: EstadoGenerico;
}

export interface ValorAtributoAdmin {
  idValor: number;
  idAtributo: number;
  valor: string;
  visualValue: string | null;
  estado: EstadoGenerico;
}

export interface PaginacionMeta {
  page: number;
  limit: number;
  total: number;
}

export interface AtributoPayload {
  nombre: string;
  tipo?: TipoAtributo;
  unidad?: string | null;
  tipoVisualizacion?: TipoVisualizacionAtributo;
}

export interface ValorAtributoPayload {
  valor: string;
  visualValue?: string | null;
}

export const getAtributosAdmin = async (
  page = 1,
  limit = 20,
  mostrarDesactivados = true,
): Promise<{ data: AtributoAdmin[]; meta: PaginacionMeta }> => {
  const { data } = await adminApi.get('/admin/atributos', {
    params: { page, limit, mostrarDesactivados },
  });
  return data;
};

export const getValoresAtributoAdmin = async (
  idAtributo: number,
  page = 1,
  limit = 20,
  mostrarDesactivados = true,
): Promise<{ data: ValorAtributoAdmin[]; meta: PaginacionMeta }> => {
  const { data } = await adminApi.get(`/admin/atributos/${idAtributo}/valores`, {
    params: { page, limit, mostrarDesactivados },
  });
  return data;
};

export const crearAtributoAdmin = async (body: AtributoPayload): Promise<AtributoAdmin> => {
  const { data } = await adminApi.post('/admin/atributos', body);
  return data.data;
};

export const actualizarAtributoAdmin = async (
  idAtributo: number,
  body: AtributoPayload,
): Promise<AtributoAdmin> => {
  const { data } = await adminApi.patch(`/admin/atributos/${idAtributo}`, body);
  return data.data;
};

export const cambiarEstadoAtributoAdmin = async (
  idAtributo: number,
  estado: EstadoGenerico,
): Promise<AtributoAdmin> => {
  const { data } = await adminApi.patch(`/admin/atributos/${idAtributo}/estado`, { estado });
  return data.data;
};

export const crearValorAtributoAdmin = async (
  idAtributo: number,
  body: ValorAtributoPayload,
): Promise<ValorAtributoAdmin> => {
  const { data } = await adminApi.post(`/admin/atributos/${idAtributo}/valores`, body);
  return data.data;
};

export const actualizarValorAtributoAdmin = async (
  idAtributo: number,
  idValor: number,
  body: ValorAtributoPayload,
): Promise<ValorAtributoAdmin> => {
  const { data } = await adminApi.patch(
    `/admin/atributos/${idAtributo}/valores/${idValor}`,
    body,
  );
  return data.data;
};

export const cambiarEstadoValorAtributoAdmin = async (
  idAtributo: number,
  idValor: number,
  estado: EstadoGenerico,
): Promise<ValorAtributoAdmin> => {
  const { data } = await adminApi.patch(
    `/admin/atributos/${idAtributo}/valores/${idValor}/estado`,
    { estado },
  );
  return data.data;
};
