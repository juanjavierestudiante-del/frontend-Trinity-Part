import adminApi from '../axios.admin';
import type { Producto } from '../../types/catalogo.types';

export type EstadoProductoAdmin = 'Borrador' | 'Activo' | 'Inactivo' | 'Descontinuado';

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
  estado: EstadoProductoAdmin;
  motivo?: string | null;
}

export interface ProductosAdminParams {
  page?: number;
  limit?: number;
  idCategoria?: number;
  estado?: EstadoProductoAdmin;
  busqueda?: string;
  mostrarDesactivados?: boolean;
}

export interface ProductoAdminListadoItem {
  idProducto: number;
  idCategoria: number;
  idAtributoPrincipal: number | null;
  idListaPrincipal: number | null;
  nombre: string;
  slug: string;
  descripcionCorta: string | null;
  descripcion: string | null;
  destacado: boolean;
  rating: string | null;
  metaTitulo: string | null;
  metaDescripcion: string | null;
  estado: EstadoProductoAdmin;
  motivoDesactivacion: string | null;
  idUsuarioDesactivo: number | null;
  fechaDesactivacion: string | null;
  fechaRegistro: string;
  fechaActualizacion: string;
  fechaPublicacion: string | null;
  categoria: { idCategoria: number; nombre: string; slug: string };
  atributoPrincipal: {
    idAtributo: number;
    nombre: string;
    tipo: string;
    tipoVisualizacion: string;
  } | null;
}

export interface ProductoAdminDetalle extends Producto {
  motivoDesactivacion: string | null;
  idUsuarioDesactivo: number | null;
  fechaDesactivacion: string | null;
  fechaRegistro: string;
  fechaActualizacion: string;
  fechaPublicacion: string | null;
}

export interface ProductoAdminListadoRespuesta {
  data: ProductoAdminListadoItem[];
  meta: { page: number; limit: number; total: number };
}

export const getProductosAdmin = async (
  params: ProductosAdminParams = {}
): Promise<ProductoAdminListadoRespuesta> => {
  const { data } = await adminApi.get<ProductoAdminListadoRespuesta>('/admin/productos', {
    params,
  });
  return data;
};

export const getProductoAdmin = async (id: number): Promise<ProductoAdminDetalle> => {
  const { data } = await adminApi.get(`/admin/productos/${id}`);
  return data.data;
};

export const crearProducto = async (body: ProductoAdminBody): Promise<ProductoAdminDetalle> => {
  const { data } = await adminApi.post('/admin/productos', body);
  return data.data;
};

export const actualizarProducto = async (
  id: number,
  body: Partial<ProductoAdminBody>
): Promise<ProductoAdminDetalle> => {
  const { data } = await adminApi.patch(`/admin/productos/${id}`, body);
  return data.data;
};

export const cambiarEstadoProducto = async (
  id: number,
  body: CambiarEstadoProductoBody
): Promise<ProductoAdminDetalle> => {
  const { data } = await adminApi.patch(`/admin/productos/${id}/estado`, body);
  return data.data;
};
