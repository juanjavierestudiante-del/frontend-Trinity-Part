import adminApi from '../axios.admin';
import type { Producto } from '../../types/catalogo.types';

export interface ProductoAdminBody {
  idCategoria: number;
  idAtributoPrincipal?: number | null;
  nombre: string;
  descripcionCorta?: string | null;
  descripcion?: string | null;
  destacado?: boolean;
  metaTitulo?: string | null;
  metaDescripcion?: string | null;
}

export interface CambiarEstadoProductoBody {
  estado: 'Borrador' | 'Activo' | 'Inactivo' | 'Descontinuado';
  motivo?: string | null;
}

export const getProductosAdmin = async (): Promise<{ data: Producto[]; meta: { page: number; limit: number; total: number } }> => {
  const { data } = await adminApi.get('/admin/productos');
  return data;
};

export const getProductoAdmin = async (id: number): Promise<Producto> => {
  const { data } = await adminApi.get(`/admin/productos/${id}`);
  return data.data;
};

export const crearProducto = async (body: ProductoAdminBody): Promise<Producto> => {
  const { data } = await adminApi.post('/admin/productos', body);
  return data.data;
};

export const actualizarProducto = async (
  id: number,
  body: Partial<ProductoAdminBody>
): Promise<Producto> => {
  const { data } = await adminApi.patch(`/admin/productos/${id}`, body);
  return data.data;
};

export const cambiarEstadoProducto = async (
  id: number,
  body: CambiarEstadoProductoBody
): Promise<Producto> => {
  const { data } = await adminApi.patch(`/admin/productos/${id}/estado`, body);
  return data.data;
};
