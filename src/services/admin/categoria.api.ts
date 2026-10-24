import adminApi from '../axios.admin';
import type { CategoriaAdmin, CategoriaAdminSinSubcategorias, EstadoCategoriaAdmin } from '../../types/catalogo.types';

export interface CategoriaPayload {
  nombre: string;
  idCategoriaPadre?: number | null;
  descripcion?: string | null;
  orden?: number;
}

export type CategoriaUpdatePayload = Partial<CategoriaPayload>;

export const getCategoriasAdmin = async (): Promise<CategoriaAdmin[]> => {
  const { data } = await adminApi.get('/admin/categorias');
  return data.data;
};

export const getCategoriaAdmin = async (id: number): Promise<CategoriaAdmin> => {
  const { data } = await adminApi.get(`/admin/categorias/${id}`);
  return data.data;
};

export const crearCategoria = async (body: CategoriaPayload): Promise<CategoriaAdminSinSubcategorias> => {
  const { data } = await adminApi.post('/admin/categorias', body);
  return data.data;
};

export const actualizarCategoria = async (
  id: number,
  body: CategoriaUpdatePayload
): Promise<CategoriaAdminSinSubcategorias> => {
  const { data } = await adminApi.patch(`/admin/categorias/${id}`, body);
  return data.data;
};

export const cambiarEstadoCategoria = async (
  id: number,
  estado: EstadoCategoriaAdmin
): Promise<{ data: CategoriaAdminSinSubcategorias; hijosInactivados: number }> => {
  const { data } = await adminApi.patch(`/admin/categorias/${id}/estado`, { estado });
  return data;
};
