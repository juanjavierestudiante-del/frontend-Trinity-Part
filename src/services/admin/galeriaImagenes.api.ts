import adminApi from '../axios.admin';
import type { ImagenProducto, ImagenVariante } from '../../types/catalogo.types';
import type { EstadoProductoAdmin } from './producto.api';

export type FiltroGaleriaImagenes =
  | 'todos'
  | 'faltantes'
  | 'producto-sin-imagen'
  | 'variantes-sin-imagen'
  | 'completos';

export interface GaleriaImagenesParams {
  page?: number;
  limit?: number;
  idCategoria?: number;
  estado?: EstadoProductoAdmin;
  busqueda?: string;
  mostrarDesactivados?: boolean;
  filtro?: FiltroGaleriaImagenes;
}

export interface GaleriaVarianteItem {
  idVariante: number;
  sku: string;
  valor: string | null;
  visualValue: string | null;
  estado: 'Activo' | 'Inactivo';
  imagenes: ImagenVariante[];
}

export interface GaleriaProductoItem {
  idProducto: number;
  nombre: string;
  slug: string;
  estado: EstadoProductoAdmin;
  categoria: { idCategoria: number; nombre: string; slug: string };
  imagenes: ImagenProducto[];
  variantes: GaleriaVarianteItem[];
}

export interface GaleriaImagenesResumen {
  productosTotal: number;
  productosConImagen: number;
  productosSinImagen: number;
  variantesTotal: number;
  variantesConImagen: number;
  variantesSinImagen: number;
}

export interface GaleriaImagenesRespuesta {
  data: GaleriaProductoItem[];
  meta: { page: number; limit: number; total: number };
  resumen: GaleriaImagenesResumen;
}

export const getGaleriaImagenes = async (
  params: GaleriaImagenesParams = {},
): Promise<GaleriaImagenesRespuesta> => {
  const { data } = await adminApi.get<GaleriaImagenesRespuesta>('/admin/imagenes/galeria', {
    params,
  });
  return data;
};
