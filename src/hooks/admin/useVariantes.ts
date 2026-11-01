import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getVariantesPorProducto,
  crearVariante,
  actualizarVariante,
  cambiarEstadoVariante,
  type VarianteBody,
  type CambiarEstadoVarianteBody,
} from '../../services/admin/variante.api';

export const useVariantesPorProducto = (idProducto: number) =>
  useQuery({
    queryKey: ['admin', 'variantes', idProducto],
    queryFn: () => getVariantesPorProducto(idProducto),
    enabled: !!idProducto,
  });

export const useCrearVariante = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: VarianteBody) => crearVariante(idProducto, body),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['admin', 'variantes', idProducto] }),
  });
};

export const useActualizarVariante = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idVariante, body }: { idVariante: number; body: Partial<VarianteBody> }) =>
      actualizarVariante(idProducto, idVariante, body),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['admin', 'variantes', idProducto] }),
  });
};

export const useCambiarEstadoVariante = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idVariante, body }: { idVariante: number; body: CambiarEstadoVarianteBody }) =>
      cambiarEstadoVariante(idProducto, idVariante, body),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['admin', 'variantes', idProducto] }),
  });
};
