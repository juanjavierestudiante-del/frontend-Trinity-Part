import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarVariante,
  cambiarEstadoVariante,
  crearVariante,
  getVariantesAdmin,
  type ActualizarVarianteBody,
  type CambiarEstadoVarianteBody,
  type CrearVarianteBody,
} from '../../services/admin/variante.api';

const invalidar = (qc: ReturnType<typeof useQueryClient>, idProducto: number) => {
  void qc.invalidateQueries({ queryKey: ['admin', 'variantes', idProducto] });
  void qc.invalidateQueries({ queryKey: ['admin', 'producto', idProducto] });
  void qc.invalidateQueries({ queryKey: ['admin', 'stock'] });
};

export const useVariantesAdmin = (idProducto: number) =>
  useQuery({
    queryKey: ['admin', 'variantes', idProducto],
    queryFn: () => getVariantesAdmin(idProducto),
    enabled: idProducto > 0,
  });

export const useCrearVarianteAdmin = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CrearVarianteBody) => crearVariante(idProducto, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const useActualizarVarianteAdmin = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idVariante,
      body,
    }: {
      idVariante: number;
      body: ActualizarVarianteBody;
    }) => actualizarVariante(idProducto, idVariante, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const useCambiarEstadoVarianteAdmin = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idVariante,
      body,
    }: {
      idVariante: number;
      body: CambiarEstadoVarianteBody;
    }) => cambiarEstadoVariante(idProducto, idVariante, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};
