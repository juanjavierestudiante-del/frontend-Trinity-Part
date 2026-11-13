import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getProductosAdmin,
  getProductoAdmin,
  crearProducto,
  actualizarProducto,
  cambiarEstadoProducto,
  type ProductoAdminBody,
  type ProductosAdminParams,
  type CambiarEstadoProductoBody,
} from '../../services/admin/producto.api';

export const useProductosAdmin = (params: ProductosAdminParams = {}) =>
  useQuery({
    queryKey: ['admin', 'productos', params],
    queryFn: () => getProductosAdmin(params),
  });

export const useProductoAdmin = (id: number) =>
  useQuery({
    queryKey: ['admin', 'producto', id],
    queryFn: () => getProductoAdmin(id),
    enabled: !!id,
  });

export const useCrearProducto = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: crearProducto,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'productos'] }),
  });
};

export const useActualizarProducto = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Partial<ProductoAdminBody> }) => actualizarProducto(id, body),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['admin', 'productos'] });
      qc.invalidateQueries({ queryKey: ['admin', 'producto', variables.id] });
    },
  });
};

export const useCambiarEstadoProducto = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idProducto, body }: { idProducto: number; body: CambiarEstadoProductoBody }) =>
      cambiarEstadoProducto(idProducto, body),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['admin', 'productos'] });
      qc.invalidateQueries({ queryKey: ['admin', 'producto', variables.idProducto] });
      qc.invalidateQueries({ queryKey: ['admin', 'variantes', variables.idProducto] });
      qc.invalidateQueries({ queryKey: ['admin', 'presentaciones', variables.idProducto] });
      qc.invalidateQueries({ queryKey: ['admin', 'listas-precio', variables.idProducto] });
      qc.invalidateQueries({ queryKey: ['admin', 'lista-precio', variables.idProducto] });
      qc.invalidateQueries({
        queryKey: ['admin', 'producto', variables.idProducto, 'atributos'],
      });
      qc.invalidateQueries({ queryKey: ['admin', 'stock'] });
    },
  });
};
