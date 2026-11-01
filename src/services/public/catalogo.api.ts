// Todas las peticiones del catálogo público.
// Usan publicApi (Axios) para hacer el fetch al backend.
// TanStack Query llama a estas funciones — no las usás directo en los componentes.

import publicApi from '../axios';
import type {
  Categoria,
  PaginaProductosPublicos,
  ProductoPublicoDetalle,
} from '../../types/catalogo.types';

// GET /api/categorias  
// Trae el árbol completo de categorías para el menú de navegación
export const getCategorias = async (): Promise<Categoria[]> => {
  const { data } = await publicApi.get('/categorias');
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

export interface FiltrosProductosPublicos {
  categoria?: string;
  busqueda?: string;
  page?: number;
  limit?: number;
}

export const getProductosPublicos = async (
  params?: FiltrosProductosPublicos
): Promise<PaginaProductosPublicos> => {
  const { data } = await publicApi.get('/productos', { params });
  return {
    data: Array.isArray(data?.data) ? data.data : [],
    meta: data?.meta ?? {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
      total: 0,
    },
  };
};

export const getProductoPublicoPorSlug = async (
  slug: string
): Promise<ProductoPublicoDetalle> => {
  const { data } = await publicApi.get(`/productos/${slug}`);
  return data?.data ?? data;
};
