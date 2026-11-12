import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarAtributoProductoAdmin,
  cambiarEstadoAtributoProductoAdmin,
  crearAtributoProductoAdmin,
  getAtributosProductoAdmin,
  type ActualizarProductoAtributoBody,
  type CrearProductoAtributoBody,
} from '../../services/admin/productoAtributo.api';
import type { EstadoGenerico } from '../../services/admin/atributoAdmin.api';

const invalidar = (qc: ReturnType<typeof useQueryClient>, idProducto: number) => {
  void qc.invalidateQueries({ queryKey: ['admin', 'producto', idProducto, 'atributos'] });
};

export const useProductoAtributosAdmin = (idProducto: number) =>
  useQuery({
    queryKey: ['admin', 'producto', idProducto, 'atributos'],
    queryFn: () => getAtributosProductoAdmin(idProducto),
    enabled: idProducto > 0,
  });

export const useCrearAtributoProductoAdmin = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CrearProductoAtributoBody) =>
      crearAtributoProductoAdmin(idProducto, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const useActualizarAtributoProductoAdmin = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idAtributo,
      body,
    }: {
      idAtributo: number;
      body: ActualizarProductoAtributoBody;
    }) => actualizarAtributoProductoAdmin(idProducto, idAtributo, body),
    onSuccess: () => invalidar(qc, idProducto),
  });
};

export const useCambiarEstadoAtributoProductoAdmin = (idProducto: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      idAtributo,
      estado,
    }: {
      idAtributo: number;
      estado: EstadoGenerico;
    }) => cambiarEstadoAtributoProductoAdmin(idProducto, idAtributo, estado),
    onSuccess: () => invalidar(qc, idProducto),
  });
};
