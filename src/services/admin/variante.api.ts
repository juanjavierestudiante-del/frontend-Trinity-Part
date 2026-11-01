import adminApi from '../axios.admin';

export interface VarianteBody {
  idValor?: number | null;
  idListaPrecio?: number;
  idMarca?: number | null;
  codigoBarras?: string | null;
  peso?: string | null;
}

export interface CambiarEstadoVarianteBody {
  estado: 'Activo' | 'Inactivo';
}

export const getVariantesPorProducto = async (idProducto: number) => {
  const { data } = await adminApi.get(`/admin/productos/${idProducto}/variantes`);
  return data.data;
};

export const crearVariante = async (idProducto: number, body: VarianteBody) => {
  const { data } = await adminApi.post(`/admin/productos/${idProducto}/variantes`, body);
  return data.data;
};

export const actualizarVariante = async (idProducto: number, idVariante: number, body: Partial<VarianteBody>) => {
  const { data } = await adminApi.patch(`/admin/productos/${idProducto}/variantes/${idVariante}`, body);
  return data.data;
};

export const cambiarEstadoVariante = async (idProducto: number, idVariante: number, body: CambiarEstadoVarianteBody) => {
  const { data } = await adminApi.patch(`/admin/productos/${idProducto}/variantes/${idVariante}/estado`, body);
  return data.data;
};
