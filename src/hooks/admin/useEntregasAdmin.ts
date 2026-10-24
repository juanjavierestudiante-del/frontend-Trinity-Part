import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarConfiguracionEntrega,
  actualizarPuntoEntrega,
  cambiarEstadoPuntoEntrega,
  crearPuntoEntrega,
  listarPuntosEntrega,
  obtenerConfiguracionEntrega,
  type ConfiguracionEntregaPayload,
  type EstadoGenerico,
  type FiltrosPuntosAdmin,
  type PuntoEntregaPayload,
  type PuntoEntregaUpdatePayload,
} from '../../services/admin/entrega.api';

const invalidarPuntos = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: ['admin', 'entregas', 'puntos'] });
};

export const usePuntosEntregaAdmin = (filtros: FiltrosPuntosAdmin = {}) =>
  useQuery({
    queryKey: [
      'admin',
      'entregas',
      'puntos',
      filtros.page ?? 1,
      filtros.estado ?? 'todos',
      filtros.tipo ?? 'todos',
    ],
    queryFn: () => listarPuntosEntrega(filtros),
    placeholderData: keepPreviousData,
  });

export const useConfiguracionEntregaAdmin = () =>
  useQuery({
    queryKey: ['admin', 'entregas', 'configuracion'],
    queryFn: obtenerConfiguracionEntrega,
  });

export const useCrearPuntoEntrega = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PuntoEntregaPayload) => crearPuntoEntrega(body),
    onSuccess: () => invalidarPuntos(qc),
  });
};

export const useActualizarPuntoEntrega = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: PuntoEntregaUpdatePayload }) =>
      actualizarPuntoEntrega(id, body),
    onSuccess: () => invalidarPuntos(qc),
  });
};

export const useCambiarEstadoPuntoEntrega = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, estado }: { id: number; estado: EstadoGenerico }) =>
      cambiarEstadoPuntoEntrega(id, estado),
    onSuccess: () => invalidarPuntos(qc),
  });
};

export const useActualizarConfiguracionEntrega = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ConfiguracionEntregaPayload) => actualizarConfiguracionEntrega(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'entregas', 'configuracion'] });
    },
  });
};
