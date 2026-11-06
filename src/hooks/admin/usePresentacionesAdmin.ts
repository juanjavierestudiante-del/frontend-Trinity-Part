import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getPresentacionesAdmin,
  crearPresentacion,
  actualizarPresentacion,
  cambiarEstadoPresentacion,
  type CrearPresentacionBody,
  type ActualizarPresentacionBody,
  type CambiarEstadoPresentacionBody,
} from '../../services/admin/presentacion.api';

const invalidar = (qc: ReturnType<typeof useQueryClient>, idProducto: number) => {
  void qc.invalidateQueries({ queryKey: ['admin', 'presentaciones', idProducto] });
  void qc.invalidateQueries({ queryKey: ['admin', 'producto', idProducto] });
  void qc.invalidateQueries({ queryKey: ['admin', 'productos'] });
};

export const usePresentacionesAdmin = (idProducto: number) =>
  useQuery({
    queryKey: ['admin', 'presentaciones', idProducto],
    queryFn: () => getPresentacionesAdmin(idProducto),
    enabled: idProducto > 0,
  });

export const useCrearPresentacion = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CrearPresentacionBody) => crearPresentacion(idProducto, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const useActualizarPresentacion = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idPresentacion,
      body,
    }: {
      idPresentacion: number;
      body: ActualizarPresentacionBody;
    }) => actualizarPresentacion(idProducto, idPresentacion, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const useCambiarEstadoPresentacion = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idPresentacion,
      body,
    }: {
      idPresentacion: number;
      body: CambiarEstadoPresentacionBody;
    }) => cambiarEstadoPresentacion(idProducto, idPresentacion, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};
