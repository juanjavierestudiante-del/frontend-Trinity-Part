// Todas las peticiones del catálogo público.
// Usan publicApi (Axios) para hacer el fetch al backend.
// TanStack Query llama a estas funciones — no las usás directo en los componentes.

import publicApi from '../axios';
import type {
  Categoria,
  PaginaProductosPublicos,
  Producto,
  ProductoPublicoDetalle,
  ResultadoPaginado,
} from '../../types/catalogo.types';

// GET /api/categorias  
// Trae el árbol completo de categorías para el menú de navegación
export const getCategorias = async (): Promise<Categoria[]> => {
  const { data } = await publicApi.get('/categorias');
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

// GET /api/productos
// Trae lista de productos activos, con filtros opcionales
export const getProductos = async (params?: {
  categoria?: string; // slug de la categoría (ej: "globos")
  q?: string;         // texto de búsqueda (ej: "globo rojo")
  page?: number;       // página solicitada cuando el API devuelve resultados paginados
}): Promise<ResultadoPaginado<Producto>> => {
  const { data } = await publicApi.get('/productos', { params });
  return data;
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

// GET /api/productos/:slug
// Trae UN producto completo con todas sus variantes, atributos, imágenes y stock
export const getProductoPorSlug = async (slug: string): Promise<Producto> => {
  const { data } = await publicApi.get(`/productos/${slug}`);
  return data;
};

export interface PrecioProductoPreview {
  lineas: Array<{
    idVariante: number;
    cantidad: number;
    idListaPrecioEfectiva: number;
    cantidadMinimaAplicada: number;
    precioPorPresentacion: string;
    subtotal: string;
  }>;
  total: string;
}

export const previsualizarPrecioProducto = async (
  idProducto: number,
  idVariante: number,
  cantidad: number
): Promise<PrecioProductoPreview> => {
  const { data } = await publicApi.post(`/productos/${idProducto}/precio`, {
    lineas: [{ idVariante, cantidad }],
  });
  return data;
};
