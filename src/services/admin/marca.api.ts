import adminApi from '../axios.admin';

export type EstadoMarca = 'Activo' | 'Inactivo';

export interface MarcaAdmin {
  idMarca: number;
  nombre: string;
  estado: EstadoMarca;
}

export interface MarcasPaginadas {
  data: MarcaAdmin[];
  meta: { page: number; limit: number; total: number };
}

export const getMarcasAdmin = async (
  page = 1,
  limit = 20,
  mostrarDesactivados = true,
): Promise<MarcasPaginadas> => {
  const { data } = await adminApi.get('/admin/marcas', {
    params: { page, limit, mostrarDesactivados },
  });
  return data;
};

export const crearMarca = async (nombre: string): Promise<MarcaAdmin> => {
  const { data } = await adminApi.post('/admin/marcas', { nombre });
  return data.data;
};

export const actualizarMarca = async (idMarca: number, nombre: string): Promise<MarcaAdmin> => {
  const { data } = await adminApi.patch(`/admin/marcas/${idMarca}`, { nombre });
  return data.data;
};

export const cambiarEstadoMarca = async (
  idMarca: number,
  estado: EstadoMarca,
): Promise<MarcaAdmin> => {
  const { data } = await adminApi.patch(`/admin/marcas/${idMarca}/estado`, { estado });
  return data.data;
};
