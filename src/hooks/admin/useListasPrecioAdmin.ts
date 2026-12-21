import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarListaPrecio,
  actualizarPrecioPresentacion,
  cambiarEstadoListaPrecio,
  cambiarEstadoPrecioPresentacion,
  crearListaPrecio,
  crearPrecioPresentacion,
  getListasPrecioAdmin,
  getPreciosPresentacionAdmin,
  type ActualizarListaPrecioBody,
  type ActualizarPrecioPresentacionBody,
  type CambiarEstadoListaPrecioBody,
  type CambiarEstadoPrecioPresentacionBody,
  type CrearListaPrecioBody,
  type CrearPrecioPresentacionBody,
} from '../../services/admin/listaPrecio.api';

const invalidar = (qc: ReturnType<typeof useQueryClient>, idProducto: number) => {
  void qc.invalidateQueries({ queryKey: ['admin', 'listas-precio', idProducto] });
  void qc.invalidateQueries({ queryKey: ['admin', 'lista-precio', idProducto] });
  void qc.invalidateQueries({ queryKey: ['admin', 'presentaciones', idProducto] });
  void qc.invalidateQueries({ queryKey: ['admin', 'producto', idProducto] });
  void qc.invalidateQueries({ queryKey: ['admin', 'productos'] });
};

export const useListasPrecioAdmin = (idProducto: number) =>
  useQuery({
    queryKey: ['admin', 'listas-precio', idProducto],
    queryFn: () => getListasPrecioAdmin(idProducto),
    enabled: idProducto > 0,
  });

export const useCrearListaPrecio = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CrearListaPrecioBody) => crearListaPrecio(idProducto, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const useActualizarListaPrecio = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idListaPrecio,
      body,
    }: {
      idListaPrecio: number;
      body: ActualizarListaPrecioBody;
    }) => actualizarListaPrecio(idProducto, idListaPrecio, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const useCambiarEstadoListaPrecio = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idListaPrecio,
      body,
    }: {
      idListaPrecio: number;
      body: CambiarEstadoListaPrecioBody;
    }) => cambiarEstadoListaPrecio(idProducto, idListaPrecio, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const usePreciosPresentacionAdmin = (
  idProducto: number,
  idListaPrecio: number,
) =>
  useQuery({
    queryKey: ['admin', 'lista-precio', idProducto, idListaPrecio, 'precios'],
    queryFn: () => getPreciosPresentacionAdmin(idProducto, idListaPrecio),
    enabled: idProducto > 0 && idListaPrecio > 0,
  });

export const useCrearPrecioPresentacion = (
  idProducto: number,
  idListaPrecio: number,
) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CrearPrecioPresentacionBody) =>
      crearPrecioPresentacion(idProducto, idListaPrecio, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const useActualizarPrecioPresentacion = (
  idProducto: number,
  idListaPrecio: number,
) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idPrecio,
      body,
    }: {
      idPrecio: number;
      body: ActualizarPrecioPresentacionBody;
    }) => actualizarPrecioPresentacion(idProducto, idListaPrecio, idPrecio, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const useCambiarEstadoPrecioPresentacion = (
  idProducto: number,
  idListaPrecio: number,
) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idPrecio,
      body,
    }: {
      idPrecio: number;
      body: CambiarEstadoPrecioPresentacionBody;
    }) =>
      cambiarEstadoPrecioPresentacion(idProducto, idListaPrecio, idPrecio, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};
