import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getProductosAdmin,
  getProductoAdmin,
  crearProducto,
  actualizarProducto,
  cambiarEstadoProducto,
  type ProductoAdminBody,
  type CambiarEstadoProductoBody,
} from '../../services/admin/producto.api';

export const useProductosAdmin = () =>
  useQuery({ queryKey: ['admin', 'productos'], queryFn: getProductosAdmin });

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

export const useCambiarEstadoProducto = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CambiarEstadoProductoBody) => cambiarEstadoProducto(idProducto, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'productos'] });
      qc.invalidateQueries({ queryKey: ['admin', 'producto', idProducto] });
    },
  });
};
