import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getPedidosAdmin,
  getPedidoAdmin,
  confirmarPedido,
  entregarPedido,
  cancelarPedido,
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

const invalidarTrasAccion = (
  qc: ReturnType<typeof useQueryClient>,
  idPedido: number,
) => {
  void qc.invalidateQueries({ queryKey: ['admin', 'pedidos'] });
  void qc.invalidateQueries({ queryKey: ['admin', 'pedido', idPedido] });
};

export const useConfirmarPedido = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (idPedido: number) => confirmarPedido(idPedido),
    onSuccess: (_data, idPedido) => invalidarTrasAccion(qc, idPedido),
  });
};

export const useEntregarPedido = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (idPedido: number) => entregarPedido(idPedido),
    onSuccess: (_data, idPedido) => invalidarTrasAccion(qc, idPedido),
  });
};

export const useCancelarPedido = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idPedido, motivo }: { idPedido: number; motivo?: string }) =>
      cancelarPedido(idPedido, motivo),
    onSuccess: (_data, { idPedido }) => invalidarTrasAccion(qc, idPedido),
  });
};
