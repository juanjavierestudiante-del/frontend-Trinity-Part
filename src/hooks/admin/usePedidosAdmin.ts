import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getPedidosAdmin,
  getPedidoAdmin,
  cambiarEstadoPedido,
  type EstadoPedido,
} from '../../services/admin/pedido.api';

export const usePedidosAdmin = (page = 1, estado?: EstadoPedido) =>
  useQuery({
    queryKey: ['admin', 'pedidos', page, estado ?? 'TODOS'],
    queryFn: () => getPedidosAdmin(page, 20, estado),
    placeholderData: keepPreviousData,
  });

export const usePedidoAdmin = (idPedido: number) =>
  useQuery({
    queryKey: ['admin', 'pedido', idPedido],
    queryFn: () => getPedidoAdmin(idPedido),
    enabled: idPedido > 0,
    staleTime: 10_000,
  });

export const useCambiarEstadoPedido = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, estado }: { id: number; estado: EstadoPedido }) =>
      cambiarEstadoPedido(id, estado),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'pedidos'] }),
  });
};
